"""
Training pipeline for CDC Diabetes classification models.
Trains Logistic Regression & Random Forest, compares metrics, and persists the optimal model.
"""

import os
import sys
import json
import joblib
import pandas as pd
import numpy as np
from datetime import datetime

# Adjust path to import sibling modules
current_dir = os.path.dirname(os.path.abspath(__file__))
ml_dir = os.path.abspath(os.path.join(current_dir, '..'))
if ml_dir not in sys.path:
    sys.path.insert(0, ml_dir)

from preprocessing.preprocessor import DiabetesPreprocessor, FEATURE_NAMES, TARGET_NAME
from evaluation.evaluate_models import evaluate_classifier

from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier

def run_training():
    print("="*60)
    print("STARTING ML MODEL TRAINING PIPELINE")
    print("="*60)

    csv_path = os.path.join(ml_dir, 'dataset', 'diabetes_binary_5050split_health_indicators_BRFSS2015.csv')
    models_dir = os.path.join(ml_dir, 'models')
    os.makedirs(models_dir, exist_ok=True)

    preprocessor = DiabetesPreprocessor()
    print("Preprocessing data and creating stratified 80/20 train/test splits...")
    X_train_scaled, X_test_scaled, y_train, y_test, X_train_raw, X_test_raw = preprocessor.prepare_train_test(csv_path)

    print(f"Training samples: {X_train_scaled.shape[0]}, Test samples: {X_test_scaled.shape[0]}")
    print(f"Features: {X_train_scaled.shape[1]}")

    # Model 1: Logistic Regression
    print("\n[1/2] Training Logistic Regression Classifier (class_weight='balanced')...")
    lr_model = LogisticRegression(
        max_iter=1000,
        class_weight='balanced',
        solver='lbfgs',
        random_state=42
    )
    lr_model.fit(X_train_scaled, y_train)
    lr_eval = evaluate_classifier(lr_model, X_test_scaled, y_test, model_name="Logistic Regression")

    # Model 2: Random Forest Classifier
    print("\n[2/2] Training Random Forest Classifier (n_estimators=100, max_depth=12)...")
    rf_model = RandomForestClassifier(
        n_estimators=100,
        max_depth=12,
        class_weight='balanced',
        min_samples_split=10,
        min_samples_leaf=4,
        random_state=42,
        n_jobs=-1
    )
    rf_model.fit(X_train_scaled, y_train)
    rf_eval = evaluate_classifier(rf_model, X_test_scaled, y_test, model_name="Random Forest")

    # Comparison and Selection
    print("\n" + "="*60)
    print("MODEL PERFORMANCE COMPARISON")
    print("="*60)
    print(f"Logistic Regression -> Accuracy: {lr_eval['accuracy']:.4f}, Recall: {lr_eval['recall']:.4f}, ROC-AUC: {lr_eval['roc_auc']:.4f}, F1: {lr_eval['f1_score']:.4f}")
    print(f"Random Forest       -> Accuracy: {rf_eval['accuracy']:.4f}, Recall: {rf_eval['recall']:.4f}, ROC-AUC: {rf_eval['roc_auc']:.4f}, F1: {rf_eval['f1_score']:.4f}")

    # Choose model with highest ROC-AUC / screening capability
    if rf_eval['roc_auc'] >= lr_eval['roc_auc']:
        best_model = rf_model
        best_eval = rf_eval
        chosen_name = "Random Forest"
        # Extract feature importances
        importances = dict(zip(FEATURE_NAMES, [round(float(v), 4) for v in rf_model.feature_importances_]))
    else:
        best_model = lr_model
        best_eval = lr_eval
        chosen_name = "Logistic Regression"
        # Extract coefficients as importance proxy
        coef_abs = np.abs(lr_model.coef_[0])
        importances = dict(zip(FEATURE_NAMES, [round(float(v), 4) for v in coef_abs]))

    print(f"\nSelected Optimal Model for Production: {chosen_name} (ROC-AUC: {best_eval['roc_auc']:.4f})")

    # Save Model Artifacts
    model_path = os.path.join(models_dir, 'best_diabetes_model.joblib')
    scaler_path = os.path.join(models_dir, 'scaler.joblib')
    metadata_path = os.path.join(models_dir, 'model_metadata.json')

    joblib.dump(best_model, model_path)
    preprocessor.save_scaler(scaler_path)

    metadata = {
        "model_type": chosen_name,
        "version": "1.0.0",
        "training_timestamp": datetime.utcnow().isoformat() + "Z",
        "dataset_name": "UCI CDC Diabetes Health Indicators BRFSS2015",
        "total_samples": int(X_train_scaled.shape[0] + X_test_scaled.shape[0]),
        "train_samples": int(X_train_scaled.shape[0]),
        "test_samples": int(X_test_scaled.shape[0]),
        "target_column": TARGET_NAME,
        "feature_names": FEATURE_NAMES,
        "feature_importances": importances,
        "evaluation_metrics": {
            "selected_model": best_eval,
            "logistic_regression": lr_eval,
            "random_forest": rf_eval
        },
        "disclaimer": (
            "This model provides statistical risk estimation based on population health surveys "
            "and does not constitute medical diagnosis or advice."
        )
    }

    with open(metadata_path, 'w') as f:
        json.dump(metadata, f, indent=2)

    print(f"\nArtifacts successfully saved:")
    print(f" - Model:    {model_path}")
    print(f" - Scaler:   {scaler_path}")
    print(f" - Metadata: {metadata_path}")

    return metadata

if __name__ == '__main__':
    run_training()
