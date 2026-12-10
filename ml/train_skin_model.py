"""
Train PyTorch Skin Disease Classifier on Curated SCIN Dataset
"""

import os
import json
import random
import numpy as np
import pandas as pd
from PIL import Image

import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
import torchvision.transforms as transforms
import torchvision.models as models
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix, classification_report

# Ensure reproducibility
SEED = 42
random.seed(SEED)
np.random.seed(SEED)
torch.manual_seed(SEED)

ML_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ML_DIR, "dataset", "scin")
MANIFEST_PATH = os.path.join(DATA_DIR, "scin_curated_multiclass.csv")
MODELS_DIR = os.path.join(ML_DIR, "models")
os.makedirs(MODELS_DIR, exist_ok=True)

MODEL_SAVE_PATH = os.path.join(MODELS_DIR, "skin_disease_model.pth")
CLASS_MAPPING_PATH = os.path.join(MODELS_DIR, "skin_classes.json")
METRICS_SAVE_PATH = os.path.join(MODELS_DIR, "skin_model_metadata.json")

class SCINImageDataset(Dataset):
    def __init__(self, df, data_dir, transform=None):
        self.df = df.reset_index(drop=True)
        self.data_dir = data_dir
        self.transform = transform

    def __len__(self):
        return len(self.df)

    def __getitem__(self, idx):
        row = self.df.iloc[idx]
        img_rel_path = row["local_relative_path"]
        img_full_path = os.path.join(self.data_dir, img_rel_path)
        
        try:
            image = Image.open(img_full_path).convert("RGB")
        except Exception as e:
            # Fallback if image has an issue
            image = Image.new("RGB", (224, 224), color=(128, 128, 128))

        if self.transform:
            image = self.transform(image)

        label = row["label_idx"]
        return image, label

def patient_level_split(df, train_ratio=0.70, val_ratio=0.15, seed=SEED):
    """
    Split at the case_id level so no patient case leaks across Train, Val, and Test.
    """
    rng = np.random.RandomState(seed)
    unique_cases = df["case_id"].unique()
    rng.shuffle(unique_cases)

    n_total = len(unique_cases)
    n_train = int(n_total * train_ratio)
    n_val = int(n_total * val_ratio)

    train_cases = set(unique_cases[:n_train])
    val_cases = set(unique_cases[n_train:n_train + n_val])
    test_cases = set(unique_cases[n_train + n_val:])

    train_df = df[df["case_id"].isin(train_cases)].copy()
    val_df = df[df["case_id"].isin(val_cases)].copy()
    test_df = df[df["case_id"].isin(test_cases)].copy()

    return train_df, val_df, test_df

def get_transforms():
    train_transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.RandomRotation(degrees=15),
        transforms.ColorJitter(brightness=0.15, contrast=0.15),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406],
                             std=[0.229, 0.224, 0.225])
    ])

    eval_transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406],
                             std=[0.229, 0.224, 0.225])
    ])

    return train_transform, eval_transform

def build_model(num_classes):
    print("Building EfficientNet-B0 transfer learning architecture...")
    try:
        # Use pretrained weights if available
        weights = models.EfficientNet_B0_Weights.DEFAULT
        model = models.efficientnet_b0(weights=weights)
    except Exception as e:
        print(f"Notice: Pretrained download: {e}. Instantiating EfficientNet-B0 with random init.")
        model = models.efficientnet_b0(weights=None)

    in_features = model.classifier[1].in_features
    model.classifier = nn.Sequential(
        nn.Dropout(p=0.3, inplace=True),
        nn.Linear(in_features, num_classes)
    )
    return model

def train_and_evaluate(epochs=12, batch_size=16, lr=1e-4):
    print("=" * 60)
    print("STARTING REAL SCIN SKIN DISEASE MODEL TRAINING")
    print("=" * 60)

    if not os.path.exists(MANIFEST_PATH):
        raise FileNotFoundError(f"Curated manifest not found at {MANIFEST_PATH}")

    df = pd.read_csv(MANIFEST_PATH)
    print(f"Loaded curated dataset: {len(df)} images across {df['case_id'].nunique()} cases.")

    # Unique classes
    classes = sorted(df["condition"].unique().tolist())
    class_to_idx = {c: i for i, c in enumerate(classes)}
    idx_to_class = {i: c for i, c in enumerate(classes)}
    df["label_idx"] = df["condition"].map(class_to_idx)

    print(f"Classes ({len(classes)}): {classes}")
    for c in classes:
        print(f"  - {c}: {sum(df['condition'] == c)} images")

    # Save class mapping
    with open(CLASS_MAPPING_PATH, "w") as f:
        json.dump({
            "class_to_idx": class_to_idx,
            "idx_to_class": idx_to_class,
            "classes": classes
        }, f, indent=2)

    # Patient-level split
    train_df, val_df, test_df = patient_level_split(df)
    print(f"\nSplit Distribution:")
    print(f"  Train: {len(train_df)} images ({train_df['case_id'].nunique()} cases)")
    print(f"  Val:   {len(val_df)} images ({val_df['case_id'].nunique()} cases)")
    print(f"  Test:  {len(test_df)} images ({test_df['case_id'].nunique()} cases)")

    # Save split manifests
    train_df.to_csv(os.path.join(DATA_DIR, "train_split.csv"), index=False)
    val_df.to_csv(os.path.join(DATA_DIR, "val_split.csv"), index=False)
    test_df.to_csv(os.path.join(DATA_DIR, "test_split.csv"), index=False)

    train_tf, eval_tf = get_transforms()
    train_dataset = SCINImageDataset(train_df, DATA_DIR, transform=train_tf)
    val_dataset = SCINImageDataset(val_df, DATA_DIR, transform=eval_tf)
    test_dataset = SCINImageDataset(test_df, DATA_DIR, transform=eval_tf)

    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True, drop_last=False)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False)
    test_loader = DataLoader(test_dataset, batch_size=batch_size, shuffle=False)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Training Device: {device}")

    model = build_model(len(classes))
    model = model.to(device)

    criterion = nn.CrossEntropyLoss()
    optimizer = optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-3)
    scheduler = optim.lr_scheduler.ReduceLROnPlateau(optimizer, mode='min', factor=0.5, patience=2)

    best_val_loss = float("inf")
    history = []

    for epoch in range(1, epochs + 1):
        model.train()
        train_loss = 0.0
        train_correct = 0
        train_total = 0

        for images, labels in train_loader:
            images = images.to(device)
            labels = labels.to(device)

            optimizer.zero_grad()
            outputs = model(images)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()

            train_loss += loss.item() * images.size(0)
            _, preds = torch.max(outputs, 1)
            train_correct += (preds == labels).sum().item()
            train_total += images.size(0)

        epoch_train_loss = train_loss / train_total
        epoch_train_acc = train_correct / train_total

        # Validation
        model.eval()
        val_loss = 0.0
        val_correct = 0
        val_total = 0
        with torch.no_grad():
            for images, labels in val_loader:
                images = images.to(device)
                labels = labels.to(device)
                outputs = model(images)
                loss = criterion(outputs, labels)

                val_loss += loss.item() * images.size(0)
                _, preds = torch.max(outputs, 1)
                val_correct += (preds == labels).sum().item()
                val_total += images.size(0)

        epoch_val_loss = val_loss / val_total
        epoch_val_acc = val_correct / val_total
        scheduler.step(epoch_val_loss)

        print(f"Epoch {epoch:2d}/{epochs} | Train Loss: {epoch_train_loss:.4f} Acc: {epoch_train_acc:.4f} | Val Loss: {epoch_val_loss:.4f} Acc: {epoch_val_acc:.4f}")

        history.append({
            "epoch": epoch,
            "train_loss": round(epoch_train_loss, 4),
            "train_acc": round(epoch_train_acc, 4),
            "val_loss": round(epoch_val_loss, 4),
            "val_acc": round(epoch_val_acc, 4)
        })

        if epoch_val_loss < best_val_loss:
            best_val_loss = epoch_val_loss
            torch.save(model.state_dict(), MODEL_SAVE_PATH)
            print(f"  --> Saved new best model checkpoint to {MODEL_SAVE_PATH}")

    # Load best model for test evaluation
    model.load_state_dict(torch.load(MODEL_SAVE_PATH, map_location=device))
    model.eval()

    test_preds = []
    test_targets = []
    with torch.no_grad():
        for images, labels in test_loader:
            images = images.to(device)
            outputs = model(images)
            _, preds = torch.max(outputs, 1)
            test_preds.extend(preds.cpu().numpy())
            test_targets.extend(labels.numpy())

    test_preds = np.array(test_preds)
    test_targets = np.array(test_targets)

    acc = accuracy_score(test_targets, test_preds)
    precision, recall, f1, _ = precision_recall_fscore_support(test_targets, test_preds, average='macro', zero_division=0)
    cm = confusion_matrix(test_targets, test_preds)

    print("\n" + "=" * 60)
    print("HELD-OUT TEST EVALUATION METRICS:")
    print("=" * 60)
    print(f"Accuracy:  {acc:.4f} ({acc*100:.2f}%)")
    print(f"Macro F1:  {f1:.4f}")
    print(f"Precision: {precision:.4f}")
    print(f"Recall:    {recall:.4f}")
    print("\nConfusion Matrix:")
    print(cm)
    print("\nClassification Report:")
    report_dict = classification_report(test_targets, test_preds, target_names=classes, output_dict=True, zero_division=0)
    print(classification_report(test_targets, test_preds, target_names=classes, zero_division=0))

    metadata = {
        "model_architecture": "EfficientNet-B0 (Transfer Learning)",
        "framework": f"PyTorch {torch.__version__}",
        "dataset": "Google SCIN Curated Multi-Class",
        "num_classes": len(classes),
        "classes": classes,
        "input_resolution": "224x224 RGB",
        "total_images": len(df),
        "train_samples": len(train_df),
        "val_samples": len(val_df),
        "test_samples": len(test_df),
        "test_metrics": {
            "accuracy": round(float(acc), 4),
            "macro_f1": round(float(f1), 4),
            "macro_precision": round(float(precision), 4),
            "macro_recall": round(float(recall), 4),
            "confusion_matrix": cm.tolist(),
            "class_report": report_dict
        },
        "training_history": history,
        "best_val_loss": round(float(best_val_loss), 4),
        "disclaimer": "Experimental prototype trained on SCIN dataset. For educational and screening triage research only. Not FDA/CE cleared for medical diagnosis."
    }

    with open(METRICS_SAVE_PATH, "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"\nMetadata and evaluation saved to {METRICS_SAVE_PATH}")
    print("TRAINING COMPLETED SUCCESSFULLY!")

if __name__ == "__main__":
    train_and_evaluate()
