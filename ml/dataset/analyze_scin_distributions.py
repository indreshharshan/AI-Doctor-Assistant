import os
import pandas as pd
import ast
import json
from collections import Counter

SCIN_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scin')
cases = pd.read_csv(os.path.join(SCIN_DIR, 'scin_cases.csv'))
labels = pd.read_csv(os.path.join(SCIN_DIR, 'scin_labels.csv'))

# Merge on case_id
merged = pd.merge(cases, labels, on='case_id', how='inner')

print(f"Total merged records: {len(merged)}")

# Image counts
img1_cnt = merged['image_1_path'].notna().sum()
img2_cnt = merged['image_2_path'].notna().sum()
img3_cnt = merged['image_3_path'].notna().sum()
total_images = img1_cnt + img2_cnt + img3_cnt

print(f"Image 1 count: {img1_cnt}")
print(f"Image 2 count: {img2_cnt}")
print(f"Image 3 count: {img3_cnt}")
print(f"Total image files referenced across all cases: {total_images}")

# Gradability analysis
gradable_cols = [c for c in labels.columns if 'gradable_for_skin_condition' in c]
print("\nGradability columns:", gradable_cols)

for c in gradable_cols:
    print(f"\nValue counts for {c}:")
    print(merged[c].value_counts(dropna=False))

# Parse weighted_skin_condition_label
def parse_dict(val):
    if pd.isna(val) or not str(val).strip():
        return {}
    try:
        return ast.literal_eval(val)
    except Exception:
        return {}

merged['weighted_dict'] = merged['weighted_skin_condition_label'].apply(parse_dict)
merged['num_conditions'] = merged['weighted_dict'].apply(len)
merged['top_condition'] = merged['weighted_dict'].apply(lambda d: max(d, key=d.get) if len(d) > 0 else None)
merged['top_weight'] = merged['weighted_dict'].apply(lambda d: max(d.values()) if len(d) > 0 else 0.0)

print("\n--- Condition count distribution per case ---")
print(merged['num_conditions'].value_counts().sort_index())

print(f"\nCases with 0 conditions (ungradable / missing): {(merged['num_conditions'] == 0).sum()}")
print(f"Cases with exactly 1 condition (unanimous / single diagnosis): {(merged['num_conditions'] == 1).sum()}")
print(f"Cases with top weight >= 0.5: {(merged['top_weight'] >= 0.5).sum()}")
print(f"Cases with top weight >= 0.6: {(merged['top_weight'] >= 0.6).sum()}")

# Top conditions overall (by top_condition frequency when top_weight >= 0.5)
high_conf = merged[merged['top_weight'] >= 0.5]
top_conditions_counter = Counter(high_conf['top_condition'].dropna())
print("\n--- Top 25 conditions where top condition weight >= 0.5 ---")
for cond, cnt in top_conditions_counter.most_common(25):
    print(f"  {cond}: {cnt} cases")

# Top conditions across all cases (where condition appeared as top)
all_top_counter = Counter(merged['top_condition'].dropna())
print("\n--- Top 25 conditions by plurality (highest weight, any weight > 0) ---")
for cond, cnt in all_top_counter.most_common(25):
    print(f"  {cond}: {cnt} cases")

# Check shot types
print("\n--- Image 1 Shot Types ---")
print(merged['image_1_shot_type'].value_counts(dropna=False))

# Check related categories
print("\n--- User Related Categories ---")
print(merged['related_category'].value_counts(dropna=False).head(10))
