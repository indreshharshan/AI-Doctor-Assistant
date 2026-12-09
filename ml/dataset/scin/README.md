# SCIN Dataset in AI-Doctor

This directory contains the curated and downloaded official SCIN (Skin Condition Image Network) dataset files.

## Files
- `scin_cases.csv`: Raw official cases metadata (5,033 cases, 57 columns).
- `scin_labels.csv`: Raw official dermatologist labels (5,033 cases, 17 columns).
- `scin_curated_multiclass.csv`: Filtered manifest of verified high-confidence cases with complete metadata.
- `scin_curated_summary.json`: Statistical summary of curated classes, shot types, and skin types.
- `images/`: Downloaded verified smartphone images.

## Downloader Usage
To download more images or all 2,139 images for the top classes:
```powershell
# Download all images for top 5 classes without limits:
python d:\AI-Doctor\ml\download_scin_dataset.py --max_per_class 0

# Or download specific classes:
python d:\AI-Doctor\ml\download_scin_dataset.py --classes Eczema Urticaria Psoriasis Acne --max_per_class 50
```
