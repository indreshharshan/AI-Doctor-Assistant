# AI Doctor Assistant (Gramin Care)

AI-driven rural healthcare platform offering symptom analysis, doctor discovery, tele-consultation, and empirical machine learning screenings.

---

## AI Skin Condition Screening Module (Powered by Google SCIN)

Empirical computer vision module for preliminary educational screening of common dermatological rash patterns using the official Skin Condition Image Network (SCIN) dataset (Google Research & Stanford Medicine).

### 1. Supported Classes (5-Class Dermatologist Curated Baseline)
- **Eczema** (Atopic Dermatitis)
- **Allergic Contact Dermatitis**
- **Urticaria** (Hives)
- **Insect Bite**
- **Folliculitis**

---

### 2. Dataset Pipeline & Licensing
- **License:** SCIN Data Use Public License (Attribution required; Re-identification of subjects strictly prohibited).
- **Dataset Location:** `ml/dataset/scin/`
- **Data Curation:** Ungradable cases (`NO_IMAGE_QUALITY_INSUFFICIENT`) and ambiguous split differentials (`weight < 0.50`) are excluded to preserve ground-truth clinical integrity.
- **Download Command:**
  ```powershell
  # Download curated dataset cohort
  python ml/download_scin_dataset.py --max_per_class 40

  # Or download all available images for top classes
  python ml/download_scin_dataset.py --max_per_class 0
  ```

---

### 3. Model Architecture & Training
- **Framework:** PyTorch (`torch`, `torchvision`)
- **Backbone:** Transfer learning with `EfficientNet-B0` (ImageNet pretrained)
- **Patient-Level Split:** Split strictly on `case_id` so identical patient cases never leak between Train (70%), Validation (15%), and Test (15%).
- **Training Command:**
  ```powershell
  python ml/train_skin_model.py
  ```
- **Saved Artifacts:**
  - `ml/models/skin_disease_model.pth`
  - `ml/models/skin_classes.json`
  - `ml/models/skin_model_metadata.json`

---

### 4. Running the Application

#### A. Backend Proxy & ML API (Port 3003)
```powershell
cd hospital-proxy
npm install
node server.js
```
Endpoints:
- `GET http://localhost:3003/api/skin-screening/status`
- `POST http://localhost:3003/api/skin-screening/predict` (multipart `image` upload)

#### B. Frontend Application (Port 5173)
```powershell
npm run dev
# Or production build:
npm run build
```
Routes:
- `/skin-screening` or `/skin-disease-screening`
- Integrates directly with `/find-doctor?specialty=Dermatologist` for clinical follow-up.

---

### 5. Medical Safety & Privacy Disclaimer
This system provides preliminary educational screening. It does not replace qualified dermatologists or provide confirmed clinical diagnoses. Uploaded images are processed in-memory/temporarily and deleted immediately after inference.
