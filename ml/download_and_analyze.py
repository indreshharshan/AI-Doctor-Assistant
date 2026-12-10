import os
import json
import pandas as pd
import numpy as np

ML_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(ML_DIR, 'dataset')
os.makedirs(DATASET_DIR, exist_ok=True)
csv_dest = os.path.join(DATASET_DIR, 'diabetes_binary_5050split_health_indicators_BRFSS2015.csv')

print("Attempting to fetch CDC Diabetes dataset (UCI ID 891)...")

df = None

# Method 1: Try ucimlrepo
try:
    from ucimlrepo import fetch_ucirepo
    cdc = fetch_ucirepo(id=891)
    X = cdc.data.features
    y = cdc.data.targets
    df = pd.concat([y, X], axis=1)
    print("Successfully retrieved from ucimlrepo! Shape:", df.shape)
except Exception as e:
    print(f"ucimlrepo method notice: {e}")

# Method 2: If ucimlrepo did not return, try direct source / Kaggle / GitHub mirror
if df is None:
    urls = [
        "https://raw.githubusercontent.com/datasets/cdc-diabetes-health-indicators/main/diabetes_binary_5050split_health_indicators_BRFSS2015.csv",
        "https://storage.googleapis.com/kaggle-data-sets/1336827/2222714/compressed/diabetes_binary_5050split_health_indicators_BRFSS2015.csv.zip",
        "https://raw.githubusercontent.com/t-davidson/CDC-Diabetes-Health-Indicators-BRFSS2015/main/diabetes_binary_5050split_health_indicators_BRFSS2015.csv"
    ]
    for url in urls:
        try:
            print(f"Trying url: {url}")
            df = pd.read_csv(url)
            print(f"Loaded successfully from {url}, shape: {df.shape}")
            break
        except Exception as err:
            print(f"Failed {url}: {err}")

if df is not None:
    # Save CSV copy
    df.to_csv(csv_dest, index=False)
    print(f"Saved dataset copy to {csv_dest}")

    # Dataset Analysis (STEP 3)
    target_col = None
    for candidate in ['Diabetes_binary', 'Diabetes_012', 'diabetes', 'target', 'Diabetes']:
        if candidate in df.columns:
            target_col = candidate
            break
    if target_col is None:
        target_col = df.columns[0]

    print("\n" + "="*50)
    print("STEP 3: DATASET COMPREHENSIVE ANALYSIS")
    print("="*50)
    print(f"Number of Rows: {df.shape[0]}")
    print(f"Number of Columns: {df.shape[1]}")
    print(f"Column Names: {list(df.columns)}")
    print("\nData Types:")
    print(df.dtypes)
    print("\nMissing Values:")
    print(df.isnull().sum())
    print(f"\nDuplicate Records: {df.duplicated().sum()}")
    print(f"\nTarget Column: {target_col}")
    print("Target Class Distribution:")
    print(df[target_col].value_counts(normalize=True))
    print(df[target_col].value_counts())

    print("\nNumerical Feature Statistics (Summary):")
    print(df.describe().T[['mean', 'std', 'min', '50%', 'max']])

    # Save summary metadata
    summary = {
        "num_rows": int(df.shape[0]),
        "num_columns": int(df.shape[1]),
        "columns": list(df.columns),
        "target_column": target_col,
        "target_distribution": {str(k): int(v) for k, v in df[target_col].value_counts().items()},
        "missing_values": int(df.isnull().sum().sum()),
        "duplicate_rows": int(df.duplicated().sum()),
        "feature_types": {col: str(dtype) for col, dtype in df.dtypes.items()}
    }

    summary_dest = os.path.join(DATASET_DIR, 'dataset_summary.json')
    with open(summary_dest, 'w') as f:
        json.dump(summary, f, indent=2)
    print("\nDataset analysis complete and summary written to ml/dataset/dataset_summary.json")
else:
    print("ERROR: Unable to load dataset.")
