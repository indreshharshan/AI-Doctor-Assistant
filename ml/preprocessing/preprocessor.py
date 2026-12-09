"""
Preprocessor module for CDC Diabetes Health Indicators dataset.
"""

import os
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import joblib

FEATURE_NAMES = [
    'HighBP', 'HighChol', 'CholCheck', 'BMI', 'Smoker', 
    'Stroke', 'HeartDiseaseorAttack', 'PhysActivity', 'Fruits', 
    'Veggies', 'HvyAlcoholConsump', 'AnyHealthcare', 'NoDocbcCost', 
    'GenHlth', 'MentHlth', 'PhysHlth', 'DiffWalk', 'Sex', 
    'Age', 'Education', 'Income'
]

TARGET_NAME = 'Diabetes_binary'

NUMERICAL_COLS = ['BMI', 'GenHlth', 'MentHlth', 'PhysHlth', 'Age', 'Education', 'Income']
BINARY_COLS = [
    'HighBP', 'HighChol', 'CholCheck', 'Smoker', 'Stroke', 
    'HeartDiseaseorAttack', 'PhysActivity', 'Fruits', 'Veggies', 
    'HvyAlcoholConsump', 'AnyHealthcare', 'NoDocbcCost', 'DiffWalk', 'Sex'
]

class DiabetesPreprocessor:
    def __init__(self, scaler_path=None):
        self.scaler = StandardScaler()
        self.feature_names = FEATURE_NAMES
        self.target_name = TARGET_NAME
        self.is_fitted = False
        self.scaler_path = scaler_path

    def load_data(self, csv_path):
        """Loads and deduplicates or inspects raw dataset."""
        df = pd.read_csv(csv_path)
        # Drop duplicates if appropriate
        df = df.drop_duplicates().reset_index(drop=True)
        return df

    def prepare_train_test(self, csv_path, test_size=0.2, random_state=42):
        """Prepares train/test split and fits scaler on numerical features."""
        df = self.load_data(csv_path)
        X = df[self.feature_names].copy()
        y = df[self.target_name].copy()

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=test_size, random_state=random_state, stratify=y
        )

        # Fit scaler on numerical columns of train set
        self.scaler.fit(X_train[NUMERICAL_COLS])
        self.is_fitted = True

        # Transform
        X_train_scaled = X_train.copy()
        X_test_scaled = X_test.copy()

        X_train_scaled[NUMERICAL_COLS] = self.scaler.transform(X_train[NUMERICAL_COLS])
        X_test_scaled[NUMERICAL_COLS] = self.scaler.transform(X_test[NUMERICAL_COLS])

        return X_train_scaled, X_test_scaled, y_train, y_test, X_train, X_test

    def save_scaler(self, path):
        """Saves fitted scaler."""
        os.makedirs(os.path.dirname(path), exist_ok=True)
        joblib.dump(self.scaler, path)

    def load_scaler(self, path):
        """Loads fitted scaler."""
        self.scaler = joblib.load(path)
        self.is_fitted = True

    def transform_single_input(self, input_dict):
        """
        Transforms a dictionary of feature inputs into a model-ready dataframe/array.
        """
        row = {}
        for feat in self.feature_names:
            val = input_dict.get(feat, 0)
            try:
                row[feat] = float(val)
            except (ValueError, TypeError):
                row[feat] = 0.0

        df_input = pd.DataFrame([row], columns=self.feature_names)
        if self.is_fitted:
            df_input[NUMERICAL_COLS] = self.scaler.transform(df_input[NUMERICAL_COLS])
        return df_input
