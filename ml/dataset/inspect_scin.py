import pandas as pd
import json

cases = pd.read_csv(r'd:\AI-Doctor\ml\dataset\scin\scin_cases.csv')
labels = pd.read_csv(r'd:\AI-Doctor\ml\dataset\scin\scin_labels.csv')

print(f"Total cases: {len(cases)}")
print(f"Total labels: {len(labels)}")

for i in range(5):
    row = labels.iloc[i]
    print(f"--- Case {row['case_id']} ---")
    print(f"Gradable 1: {row['dermatologist_gradable_for_skin_condition_1']}, 2: {row['dermatologist_gradable_for_skin_condition_2']}, 3: {row['dermatologist_gradable_for_skin_condition_3']}")
    print(f"Weighted label: {row['weighted_skin_condition_label']}")
    print(f"Raw names: {row['dermatologist_skin_condition_on_label_name']}")
    print(f"Confidence: {row['dermatologist_skin_condition_confidence']}")
