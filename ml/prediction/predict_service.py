"""
Prediction & Inference service for AI Disease (Diabetes) Risk Estimation.
"""

import os
import sys
import json
import joblib
import pandas as pd
import numpy as np

current_dir = os.path.dirname(os.path.abspath(__file__))
ml_dir = os.path.abspath(os.path.join(current_dir, '..'))
if ml_dir not in sys.path:
    sys.path.insert(0, ml_dir)

from preprocessing.preprocessor import DiabetesPreprocessor, FEATURE_NAMES

class DiabetesPredictionService:
    def __init__(self, models_dir=None):
        if models_dir is None:
            models_dir = os.path.join(ml_dir, 'models')
        self.models_dir = models_dir
        self.model = None
        self.preprocessor = None
        self.metadata = None
        self.load_artifacts()

    def load_artifacts(self):
        model_path = os.path.join(self.models_dir, 'best_diabetes_model.joblib')
        scaler_path = os.path.join(self.models_dir, 'scaler.joblib')
        meta_path = os.path.join(self.models_dir, 'model_metadata.json')

        if os.path.exists(model_path) and os.path.exists(scaler_path):
            self.model = joblib.load(model_path)
            self.preprocessor = DiabetesPreprocessor()
            self.preprocessor.load_scaler(scaler_path)
            if os.path.exists(meta_path):
                with open(meta_path, 'r') as f:
                    self.metadata = json.load(f)
        else:
            print("Warning: Model artifacts not found. Please train models first.")

    def predict_risk(self, patient_data):
        """
        Executes prediction and generates comprehensive risk assessment.
        """
        if self.model is None or self.preprocessor is None:
            self.load_artifacts()
            if self.model is None:
                raise RuntimeError("ML model artifacts are missing. Run training pipeline first.")

        # Transform inputs
        X_input = self.preprocessor.transform_single_input(patient_data)
        
        # Predict probability
        proba = self.model.predict_proba(X_input)[0][1] # Probability of Class 1 (Diabetes/Prediabetes)
        risk_percentage = round(float(proba * 100), 1)

        # Classify Risk Level
        if risk_percentage < 30.0:
            risk_level = "LOW"
            risk_color = "#10B981" # Green
        elif risk_percentage < 60.0:
            risk_level = "MODERATE"
            risk_color = "#F59E0B" # Amber
        else:
            risk_level = "HIGH"
            risk_color = "#EF4444" # Red

        # Identify Specific Contributing Risk Factors
        contributing_factors = self._identify_contributing_factors(patient_data)

        # Formulate Tailored Clinical & Lifestyle Guidance
        general_guidance = self._formulate_guidance(risk_level, contributing_factors, patient_data)

        return {
            "risk_score_percentage": risk_percentage,
            "risk_level": risk_level,
            "risk_color": risk_color,
            "contributing_factors": contributing_factors,
            "general_guidance": general_guidance,
            "model_version": self.metadata.get("version", "1.0.0") if self.metadata else "1.0.0",
            "model_type": self.metadata.get("model_type", "Random Forest") if self.metadata else "Machine Learning",
            "disclaimer": (
                "This AI-generated screening result is for educational and informational purposes only "
                "and is not a medical diagnosis. Please consult a qualified healthcare professional for formal medical advice."
            )
        }

    def _identify_contributing_factors(self, data):
        factors = []
        high_bp = int(data.get('HighBP', 0))
        high_chol = int(data.get('HighChol', 0))
        bmi = float(data.get('BMI', 25))
        smoker = int(data.get('Smoker', 0))
        stroke = int(data.get('Stroke', 0))
        heart = int(data.get('HeartDiseaseorAttack', 0))
        phys_act = int(data.get('PhysActivity', 1))
        gen_hlth = int(data.get('GenHlth', 2))
        age = int(data.get('Age', 5))
        diff_walk = int(data.get('DiffWalk', 0))
        fruits = int(data.get('Fruits', 1))
        veggies = int(data.get('Veggies', 1))

        if high_bp == 1:
            factors.append({
                "factor": "Hypertension (High Blood Pressure)",
                "impact": "High",
                "detail": "Hypertension is strongly correlated with metabolic syndrome and insulin resistance."
            })
        if high_chol == 1:
            factors.append({
                "factor": "Elevated Blood Cholesterol",
                "impact": "High",
                "detail": "High LDL and dyslipidemia compound microvascular and cardiometabolic risks."
            })
        if bmi >= 30:
            factors.append({
                "factor": f"Elevated BMI ({bmi:.1f} kg/m² - Obesity range)",
                "impact": "High",
                "detail": "Adiposity significantly contributes to peripheral insulin receptor desensitization."
            })
        elif bmi >= 25:
            factors.append({
                "factor": f"Overweight BMI ({bmi:.1f} kg/m²)",
                "impact": "Moderate",
                "detail": "Weight management can substantially reduce progressive diabetes risk."
            })
        if heart == 1 or stroke == 1:
            factors.append({
                "factor": "History of Cardiovascular Event / Stroke",
                "impact": "High",
                "detail": "Existing vascular complications heighten overall metabolic risk profile."
            })
        if phys_act == 0:
            factors.append({
                "factor": "Sedentary Lifestyle (No regular physical activity)",
                "impact": "Moderate",
                "detail": "Physical inactivity reduces glucose uptake by skeletal muscle tissue."
            })
        if smoker == 1:
            factors.append({
                "factor": "Smoking History",
                "impact": "Moderate",
                "detail": "Nicotine exposure increases systemic inflammation and impairs cellular insulin action."
            })
        if age >= 9: # 60+ years in BRFSS scale
            factors.append({
                "factor": "Age Category (>60 years)",
                "impact": "Moderate",
                "detail": "Natural metabolic decline increases baseline incidence with advancing age."
            })
        if gen_hlth >= 4:
            factors.append({
                "factor": "Self-reported Fair/Poor General Health Status",
                "impact": "Moderate",
                "detail": "Overall physiological strain is linked with higher metabolic vulnerability."
            })
        if diff_walk == 1:
            factors.append({
                "factor": "Difficulty Walking or Mobility Limitations",
                "impact": "Moderate",
                "detail": "Mobility challenges reduce daily caloric expenditure and aerobic capacity."
            })
        if fruits == 0 and veggies == 0:
            factors.append({
                "factor": "Low Dietary Fiber & Micronutrient Intake",
                "impact": "Low",
                "detail": "Diets deficient in fresh vegetables and whole fruits lack protective antioxidants and soluble fiber."
            })

        if not factors:
            factors.append({
                "factor": "Healthy Lifestyle Baseline",
                "impact": "Positive",
                "detail": "No major primary metabolic risk flags detected in reported indicators."
            })

        return factors

    def _formulate_guidance(self, risk_level, contributing_factors, data):
        guidelines = []
        if risk_level == "HIGH":
            guidelines.append("Schedule a comprehensive screening (Fasting Plasma Glucose or HbA1c test) with a licensed physician.")
            guidelines.append("Consult a dietitian to establish an individualized low-glycemic, high-fiber nutritional plan.")
            guidelines.append("Regularly monitor blood pressure and lipid profile under clinical supervision.")
        elif risk_level == "MODERATE":
            guidelines.append("Consider annual routine metabolic health check-ups with your primary care provider.")
            guidelines.append("Incorporate at least 150 minutes of moderate-intensity aerobic exercise weekly (e.g. brisk walking, cycling).")
            guidelines.append("Prioritize whole grains, leafy green vegetables, lean proteins, and reduce refined carbohydrates.")
        else:
            guidelines.append("Maintain your current positive physical activity and healthy nutritional routines.")
            guidelines.append("Continue periodic routine health evaluations and preventative wellness practices.")
            guidelines.append("Ensure consistent sleep hygiene (7-8 hours nightly) and stress management.")

        # Specific factor-based recommendations
        if int(data.get('Smoker', 0)) == 1:
            guidelines.append("Discuss smoking cessation strategies and support resources with a healthcare professional.")
        if float(data.get('BMI', 25)) >= 25:
            guidelines.append("Target a modest 5-7% weight reduction to significantly enhance cellular insulin sensitivity.")

        guidelines.append("Always discuss any major dietary or exercise changes with your healthcare provider.")
        return guidelines
