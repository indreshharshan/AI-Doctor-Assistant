"""
SCIN (Skin Condition Image Network) Dataset Downloader and Curation Pipeline
Official sources:
- GitHub: https://github.com/google-research-datasets/scin
- GCS: https://storage.googleapis.com/dx-scin-public-data/
- Hugging Face: https://huggingface.co/datasets/google/scin

License: SCIN Data Use License (Strictly prohibits re-identification)
"""

import os
import ast
import json
import time
import argparse
import urllib.request
import concurrent.futures
import pandas as pd
from PIL import Image

GCS_BASE_URL = "https://storage.googleapis.com/dx-scin-public-data/"
CASES_CSV_URL = f"{GCS_BASE_URL}dataset/scin_cases.csv"
LABELS_CSV_URL = f"{GCS_BASE_URL}dataset/scin_labels.csv"

# Recommended top classes for initial multi-class classification
DEFAULT_TOP_CLASSES = [
    "Eczema",
    "Allergic Contact Dermatitis",
    "Urticaria",
    "Insect Bite",
    "Folliculitis"
]

def download_file(url, dest_path, timeout=30):
    """Download a file with retry and streaming to disk."""
    if os.path.exists(dest_path) and os.path.getsize(dest_path) > 0:
        return True, "Already exists", os.path.getsize(dest_path)
    
    os.makedirs(os.path.dirname(dest_path), exist_ok=True)
    temp_path = f"{dest_path}.tmp"
    
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
    req = urllib.request.Request(url, headers=headers)
    
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as response, open(temp_path, "wb") as out_file:
                while True:
                    chunk = response.read(64 * 1024)
                    if not chunk:
                        break
                    out_file.write(chunk)
            
            # Atomic rename
            if os.path.exists(dest_path):
                os.remove(dest_path)
            os.rename(temp_path, dest_path)
            return True, "Downloaded", os.path.getsize(dest_path)
        except Exception as e:
            if os.path.exists(temp_path):
                try: os.remove(temp_path)
                except: pass
            if attempt == 2:
                return False, str(e), 0
            time.sleep(1.0 * (attempt + 1))
            
    return False, "Failed after retries", 0

def parse_weighted_label(val):
    if pd.isna(val) or not str(val).strip():
        return {}
    try:
        return ast.literal_eval(val)
    except Exception:
        return {}

def prepare_curated_metadata(data_dir, top_classes=None, min_weight=0.50):
    cases_path = os.path.join(data_dir, "scin_cases.csv")
    labels_path = os.path.join(data_dir, "scin_labels.csv")
    
    if not os.path.exists(cases_path) or not os.path.exists(labels_path):
        print("Downloading official SCIN metadata CSVs...")
        success, msg, _ = download_file(CASES_CSV_URL, cases_path)
        if not success:
            raise RuntimeError(f"Failed to download scin_cases.csv: {msg}")
        success, msg, _ = download_file(LABELS_CSV_URL, labels_path)
        if not success:
            raise RuntimeError(f"Failed to download scin_labels.csv: {msg}")
            
    cases = pd.read_csv(cases_path)
    labels = pd.read_csv(labels_path)
    merged = pd.merge(cases, labels, on="case_id", how="inner")
    
    # 1. Filter Gradable cases: dermatologist marked image quality as sufficient
    # Ungradable cases (e.g. NO_IMAGE_QUALITY_INSUFFICIENT) must be strictly excluded
    gradable_mask = merged["dermatologist_gradable_for_skin_condition_1"].str.contains("YES", na=False)
    filtered = merged[gradable_mask].copy()
    
    # 2. Extract consensus condition and confidence weight
    filtered["weighted_dict"] = filtered["weighted_skin_condition_label"].apply(parse_weighted_label)
    filtered["consensus_condition"] = filtered["weighted_dict"].apply(
        lambda d: max(d, key=d.get) if len(d) > 0 else None
    )
    filtered["consensus_weight"] = filtered["weighted_dict"].apply(
        lambda d: max(d.values()) if len(d) > 0 else 0.0
    )
    
    # 3. Filter minimum weight (exclude ambiguous / conflicting differentials)
    filtered = filtered[filtered["consensus_weight"] >= min_weight].copy()
    
    # 4. Filter selected target classes if specified
    if top_classes:
        filtered = filtered[filtered["consensus_condition"].isin(top_classes)].copy()
        
    # Unroll into per-image records
    image_records = []
    for _, row in filtered.iterrows():
        for img_col, shot_col in [("image_1_path", "image_1_shot_type"), 
                                  ("image_2_path", "image_2_shot_type"), 
                                  ("image_3_path", "image_3_shot_type")]:
            rel_path = row[img_col]
            if pd.notna(rel_path) and str(rel_path).strip():
                filename = os.path.basename(str(rel_path))
                image_records.append({
                    "case_id": row["case_id"],
                    "condition": row["consensus_condition"],
                    "consensus_weight": row["consensus_weight"],
                    "shot_type": row[shot_col] if pd.notna(row[shot_col]) else "UNKNOWN",
                    "fitzpatrick_skin_type": row["fitzpatrick_skin_type"] if pd.notna(row["fitzpatrick_skin_type"]) else "UNSPECIFIED",
                    "age_group": row["age_group"] if pd.notna(row["age_group"]) else "UNSPECIFIED",
                    "sex_at_birth": row["sex_at_birth"] if pd.notna(row["sex_at_birth"]) else "UNSPECIFIED",
                    "related_category": row["related_category"] if pd.notna(row["related_category"]) else "UNSPECIFIED",
                    "remote_image_path": str(rel_path),
                    "filename": filename,
                    "local_relative_path": os.path.join("images", filename)
                })
                
    df_images = pd.DataFrame(image_records)
    return df_images, merged

def download_images(df_images, data_dir, max_per_class=None, max_workers=8):
    images_dir = os.path.join(data_dir, "images")
    os.makedirs(images_dir, exist_ok=True)
    
    if max_per_class is not None:
        selected_dfs = []
        for cond, group in df_images.groupby("condition"):
            selected_dfs.append(group.head(max_per_class))
        to_download_df = pd.concat(selected_dfs).reset_index(drop=True)
    else:
        to_download_df = df_images.copy()
        
    print(f"\nTarget images to download: {len(to_download_df)} across {to_download_df['condition'].nunique()} conditions")
    print("Class breakdown for download target:")
    for cond, cnt in to_download_df["condition"].value_counts().items():
        print(f"  - {cond}: {cnt} images")
        
    tasks = []
    for _, row in to_download_df.iterrows():
        remote_rel = row["remote_image_path"]
        url = f"{GCS_BASE_URL}{remote_rel}"
        dest = os.path.join(data_dir, row["local_relative_path"])
        tasks.append((url, dest, row["filename"], row["condition"]))
        
    downloaded_count = 0
    already_exist_count = 0
    failed_count = 0
    total_bytes = 0
    start_time = time.time()
    
    def worker(item):
        u, d, fn, c = item
        ok, status, sz = download_file(u, d)
        return ok, status, sz, fn, c
        
    print(f"\nStarting parallel download with {max_workers} worker threads...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as executor:
        future_to_item = {executor.submit(worker, t): t for t in tasks}
        completed = 0
        total_tasks = len(tasks)
        for future in concurrent.futures.as_completed(future_to_item):
            completed += 1
            ok, status, sz, fn, c = future.result()
            if ok:
                if status == "Downloaded":
                    downloaded_count += 1
                else:
                    already_exist_count += 1
                total_bytes += sz
            else:
                failed_count += 1
                print(f"[ERROR] Failed {fn}: {status}")
                
            if completed % 25 == 0 or completed == total_tasks:
                elapsed = time.time() - start_time
                mb = total_bytes / (1024 * 1024)
                rate = mb / elapsed if elapsed > 0 else 0
                print(f"Progress: {completed}/{total_tasks} ({completed/total_tasks*100:.1f}%) | {mb:.1f} MB total ({rate:.2f} MB/s)")
                
    elapsed = time.time() - start_time
    print(f"\nDownload Summary:")
    print(f"  Successfully retrieved: {downloaded_count + already_exist_count} images ({downloaded_count} new, {already_exist_count} cached)")
    print(f"  Failed: {failed_count}")
    print(f"  Total size: {total_bytes / (1024*1024):.2f} MB")
    print(f"  Elapsed time: {elapsed:.2f} seconds")
    
    return to_download_df

def verify_images(df, data_dir):
    print("\nVerifying downloaded image integrity...")
    valid_records = []
    corrupted_count = 0
    
    for _, row in df.iterrows():
        abs_path = os.path.join(data_dir, row["local_relative_path"])
        if not os.path.exists(abs_path):
            continue
        try:
            with Image.open(abs_path) as img:
                w, h = img.size
                fmt = img.format
                mode = img.mode
            valid_records.append({
                **row.to_dict(),
                "width": w,
                "height": h,
                "format": fmt,
                "channels": mode,
                "file_size_bytes": os.path.getsize(abs_path)
            })
        except Exception as e:
            corrupted_count += 1
            print(f"Corrupted image {abs_path}: {e}")
            
    df_valid = pd.DataFrame(valid_records)
    print(f"Image Verification: {len(df_valid)} valid images, {corrupted_count} corrupted images.")
    return df_valid

def main():
    default_data_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dataset", "scin")
    parser = argparse.ArgumentParser(description="Download and curate SCIN dataset for skin disease classification")
    parser.add_argument("--data_dir", type=str, default=default_data_dir, help="Local directory for SCIN dataset")
    parser.add_argument("--classes", nargs="+", default=DEFAULT_TOP_CLASSES, help="Target conditions to include")
    parser.add_argument("--max_per_class", type=int, default=40, help="Max images per class (default 40 for fast verified setup, set 0 for all)")
    parser.add_argument("--workers", type=int, default=8, help="Number of concurrent worker threads")
    parser.add_argument("--min_weight", type=float, default=0.50, help="Minimum consensus weight")
    
    args = parser.parse_args()
    data_dir = args.data_dir
    os.makedirs(data_dir, exist_ok=True)
    
    max_per_class = None if args.max_per_class <= 0 else args.max_per_class
    
    print("=" * 60)
    print("SCIN DATASET PIPELINE: DOWNLOAD, CURATION & VERIFICATION")
    print("=" * 60)
    print(f"Data directory: {data_dir}")
    print(f"Target classes: {args.classes}")
    print(f"Max images per class: {max_per_class if max_per_class else 'ALL'}")
    
    # 1. Curate metadata
    df_images, raw_merged = prepare_curated_metadata(data_dir, top_classes=args.classes, min_weight=args.min_weight)
    
    # 2. Download selected images
    df_downloaded = download_images(df_images, data_dir, max_per_class=max_per_class, max_workers=args.workers)
    
    # 3. Verify images
    df_verified = verify_images(df_downloaded, data_dir)
    
    # 4. Save clean curated manifest
    manifest_csv = os.path.join(data_dir, "scin_curated_multiclass.csv")
    df_verified.to_csv(manifest_csv, index=False)
    print(f"\nCurated dataset manifest saved to: {manifest_csv}")
    
    # 5. Save summary JSON
    summary = {
        "dataset_name": "Skin Condition Image Network (SCIN)",
        "source": "Official Google Research / Stanford Medicine (dx-scin-public-data)",
        "license": "SCIN Data Use License (Attribution required, Re-identification strictly prohibited)",
        "raw_total_cases": int(len(raw_merged)),
        "gradable_cases": int(raw_merged["dermatologist_gradable_for_skin_condition_1"].str.contains("YES", na=False).sum()),
        "ungradable_insufficient_quality_cases": int(raw_merged["dermatologist_gradable_for_skin_condition_1"].str.contains("NO_IMAGE_QUALITY", na=False).sum()),
        "classes": args.classes,
        "min_consensus_weight": args.min_weight,
        "downloaded_and_verified_images": int(len(df_verified)),
        "class_distribution": {k: int(v) for k, v in df_verified["condition"].value_counts().items()},
        "shot_type_distribution": {k: int(v) for k, v in df_verified["shot_type"].value_counts().items()},
        "fitzpatrick_distribution": {k: int(v) for k, v in df_verified["fitzpatrick_skin_type"].value_counts().items()}
    }
    
    summary_path = os.path.join(data_dir, "scin_curated_summary.json")
    with open(summary_path, "w") as f:
        json.dump(summary, f, indent=2)
    print(f"Pipeline summary saved to: {summary_path}")
    print("\nDataset preparation completed successfully!")

if __name__ == "__main__":
    main()
