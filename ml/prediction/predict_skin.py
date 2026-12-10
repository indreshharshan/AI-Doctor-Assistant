"""
Inference Engine for Skin Disease Screening using trained SCIN Model
"""

import os
import sys
import json
import argparse
from PIL import Image

import torch
import torch.nn as nn
import torchvision.transforms as transforms
import torchvision.models as models

ML_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODELS_DIR = os.path.join(ML_DIR, "models")
MODEL_WEIGHTS_PATH = os.path.join(MODELS_DIR, "skin_disease_model.pth")
CLASS_MAPPING_PATH = os.path.join(MODELS_DIR, "skin_classes.json")
METADATA_PATH = os.path.join(MODELS_DIR, "skin_model_metadata.json")

# Clinical educational guidance by condition
CONDITION_GUIDANCE = {
    "Eczema": {
        "description": "Atopic dermatitis or eczema typically presents with dry, itchy, red patches and impaired skin barrier function.",
        "urgency": "Routine Clinical Follow-up",
        "safe_next_steps": [
            "Keep the skin moisturized with gentle, fragrance-free emollient creams.",
            "Avoid hot water and harsh detergents or soaps.",
            "Consult a dermatologist if patches spread, crack, or show signs of infection (pus, warmth)."
        ]
    },
    "Allergic Contact Dermatitis": {
        "description": "An inflammatory skin reaction caused by contact with a specific allergen such as nickel, plants (poison ivy), fragrances, or cosmetics.",
        "urgency": "Non-Emergency Evaluation",
        "safe_next_steps": [
            "Identify and discontinue contact with suspected environmental irritants or new skin products.",
            "Apply cool, wet compresses to soothe intense localized itching.",
            "Visit a dermatologist or allergist for patch testing if the rash recurs or persists."
        ]
    },
    "Urticaria": {
        "description": "Urticaria (hives) is characterized by raised, pruritic, transient erythematous wheals often triggered by allergies, infections, or stress.",
        "urgency": "Prompt Attention (Emergency if Systemic)",
        "safe_next_steps": [
            "Monitor closely: if accompanied by lip/tongue swelling, shortness of breath, or dizziness, seek IMMEDIATE emergency care.",
            "Avoid scratching, tight friction clothing, and overheated environments.",
            "Schedule a medical consultation for allergy evaluation and antihistamine therapy."
        ]
    },
    "Insect Bite": {
        "description": "Localized inflammatory and punctate cutaneous reaction following a bite or sting from an arthropod.",
        "urgency": "General Self-Care & Monitoring",
        "safe_next_steps": [
            "Cleanse the affected area with mild soap and water.",
            "Apply a cold pack to reduce localized swelling and avoid scratching to prevent secondary bacterial infection.",
            "Seek immediate care if a bullseye pattern develops or if you develop fever, chills, or widespread hives."
        ]
    },
    "Folliculitis": {
        "description": "Inflammation or superficial bacterial/fungal infection of one or more hair follicles.",
        "urgency": "Routine Clinical Follow-up",
        "safe_next_steps": [
            "Clean the area gently with antibacterial cleanser and warm compresses.",
            "Avoid shaving, tight synthetic clothing, or squeezing pustules.",
            "Consult a healthcare professional if lesions enlarge, turn into painful boils, or do not resolve within a week."
        ]
    }
}

DEFAULT_GUIDANCE = {
    "description": "Skin condition presenting with observable erythema or cutaneous changes.",
    "urgency": "Dermatology Evaluation Recommended",
    "safe_next_steps": [
        "Avoid aggressive scrubbing, picking, or unverified topical remedies.",
        "Take clear photos in natural light to track any changes in size or color.",
        "Schedule an evaluation with a board-certified dermatologist for definitive physical exam."
    ]
}

def load_classes():
    if not os.path.exists(CLASS_MAPPING_PATH):
        raise FileNotFoundError(f"Class mapping file missing: {CLASS_MAPPING_PATH}")
    with open(CLASS_MAPPING_PATH, "r") as f:
        data = json.load(f)
    return data["classes"]

def load_model(classes):
    if not os.path.exists(MODEL_WEIGHTS_PATH):
        raise FileNotFoundError(f"Model weights missing: {MODEL_WEIGHTS_PATH}. Model must be trained before inference.")
        
    model = models.efficientnet_b0(weights=None)
    in_features = model.classifier[1].in_features
    model.classifier = nn.Sequential(
        nn.Dropout(p=0.3, inplace=True),
        nn.Linear(in_features, len(classes))
    )
    
    state_dict = torch.load(MODEL_WEIGHTS_PATH, map_location=torch.device("cpu"))
    model.load_state_dict(state_dict)
    model.eval()
    return model

def get_inference_transform():
    return transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406],
                             std=[0.229, 0.224, 0.225])
    ])

def predict_image(image_path):
    if not os.path.exists(image_path):
        return {
            "status": "error",
            "error_type": "FILE_NOT_FOUND",
            "message": f"Image file not found at: {image_path}"
        }
        
    try:
        with Image.open(image_path) as img:
            image_rgb = img.convert("RGB")
            width, height = img.size
    except Exception as e:
        return {
            "status": "error",
            "error_type": "INVALID_IMAGE",
            "message": f"Could not decode image file: {str(e)}"
        }

    try:
        classes = load_classes()
        model = load_model(classes)
    except Exception as e:
        return {
            "status": "model_unavailable",
            "error_type": "MODEL_LOAD_FAILED",
            "message": f"Trained model artifacts are unavailable: {str(e)}"
        }

    transform = get_inference_transform()
    input_tensor = transform(image_rgb).unsqueeze(0) # (1, 3, 224, 224)

    with torch.no_grad():
        logits = model(input_tensor)
        probabilities = torch.softmax(logits, dim=1).squeeze(0).numpy()

    ranked_indices = probabilities.argsort()[::-1]
    
    top_class = classes[ranked_indices[0]]
    top_confidence = float(probabilities[ranked_indices[0]])

    ranked_predictions = []
    for idx in ranked_indices:
        cls_name = classes[idx]
        conf = float(probabilities[idx])
        guidance = CONDITION_GUIDANCE.get(cls_name, DEFAULT_GUIDANCE)
        ranked_predictions.append({
            "condition": cls_name,
            "confidence_score": round(conf, 4),
            "confidence_percentage": round(conf * 100, 1),
            "description": guidance["description"],
            "urgency": guidance["urgency"],
            "safe_next_steps": guidance["safe_next_steps"]
        })

    primary_guidance = CONDITION_GUIDANCE.get(top_class, DEFAULT_GUIDANCE)

    return {
        "status": "success",
        "top_prediction": top_class,
        "confidence_score": round(top_confidence, 4),
        "confidence_percentage": round(top_confidence * 100, 1),
        "urgency_level": primary_guidance["urgency"],
        "condition_summary": primary_guidance["description"],
        "safe_next_steps": primary_guidance["safe_next_steps"],
        "ranked_possibilities": ranked_predictions,
        "input_metadata": {
            "width": width,
            "height": height,
            "channels": "RGB"
        },
        "model_metadata": {
            "model_version": "1.0.0 (SCIN EfficientNet-B0)",
            "supported_classes": classes,
            "dataset": "Google SCIN Dataset (Stanford Medicine Collaboration)"
        },
        "medical_disclaimer": "This analysis provides preliminary computer vision screening for educational purposes. It does not replace clinical evaluation or constitute a definitive medical diagnosis. If you experience severe pain, spreading redness, fever, or swelling of the face/airway, seek emergency medical care immediately."
    }

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"status": "error", "message": "Usage: python predict_skin.py <image_path>"}))
        sys.exit(1)
        
    image_path = sys.argv[1]
    result = predict_image(image_path)
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
