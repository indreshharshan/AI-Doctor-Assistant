<div align="center">

# **Gramin Care: AI Doctor Assistant ❤️🩺**
  
<img width="1250" height="603" alt="image" src="https://github.com/user-attachments/assets/0bd0e5fc-cbd3-4cfc-8a13-e80f7ea9c749"https://ai-doctor-assist.vercel.app/ />

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-20-339933?logo=nodedotjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-3-3776AB?logo=python&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?logo=pytorch&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)


</div>

---

## 📖 About

AI-driven rural healthcare platform offering symptom analysis, disease-risk prediction, skin screening, diet & fitness plans, doctor discovery and tele-consultation. Built as a 3-tier monorepo:

| Folder | Stack |
|---|---|
| `frontend/` | React 19, Vite, Tailwind CSS, Framer Motion, React Router, i18next |
| `backend/` | Node.js, Express, Multer, CORS |
| `ml/` | Python, scikit-learn, pandas, PyTorch, torchvision |

Every key feature has a **client-side fallback**, so the app still works if the server is down.

## ✨ Features

| Module | What it does |
|---|---|
| 🗣️ **Symptom Triage** | Voice input, guided form, and Groq-powered AI chatbot |
| ❤️ **Disease Risk** | Random Forest on CDC BRFSS data → risk score, factors, A4 PDF report, WhatsApp share, specialist booking |
| 🔬 **Skin Screening** | EfficientNet-B0 on Google SCIN → ranked conditions, urgency level, guidance |
| 🥗 **Fitness & Diet** | Yoga, Gym, Zumba, Meditation, Mental Health + 7-day Desi diet plan with smart swaps, habit streaks, grocery list, AI Plate Snap |
| 🏥 **Care Access** | Clinic discovery, doctor booking, video consultation |

## 🚀 Quick Start

```bash
git clone https://github.com/<indreshharshan>/AI-Doctor.git
cd AI-Doctor

# ML dependencies
cd ml && python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt && cd ..

# Backend (port 3003)
cd backend && npm install && node server.js

# Frontend (port 5173) - new terminal
cd frontend && npm install && npm run dev
```

## 📡 API

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/ai/disease-risk` | Disease risk prediction |
| `GET` | `/api/skin-screening/status` | Skin service status |
| `POST` | `/api/skin-screening/predict` | Skin image prediction (multipart `image`) |
| `GET` | `/api/hospitals` | Nearby clinics |

## 🧠 ML Models

**Disease Risk** — Random Forest (`best_diabetes_model.joblib`, `scaler.joblib`) trained on CDC BRFSS.

**Skin Screening** — EfficientNet-B0 (ImageNet pretrained) on the [Google SCIN](https://github.com/google-research-datasets/scin) dataset. Classes: Eczema, Allergic Contact Dermatitis, Urticaria, Insect Bite, Folliculitis. Split by `case_id` (70/15/15) to prevent patient leakage.

```bash
python ml/download_scin_dataset.py --max_per_class 40
python ml/train_skin_model.py
```

## ☁️ Deployment

- **Frontend → Vercel:** `npm run build` (output `dist/`), using `frontend/vercel.json`. Set `VITE_API_BASE_URL` and `VITE_GROQ_API_KEY`.
- **Backend + ML → Render / Railway:** root `Dockerfile` (Node 20 + Python venv + CPU PyTorch).

## ⚕️ Disclaimer

Preliminary educational screening only. Not a replacement for qualified doctors and not a confirmed diagnosis. Uploaded images are processed temporarily and deleted right after inference. SCIN data: attribution required, re-identification prohibited.

---

<div align="center">

**Design & Developed by Indresh Harshan❤️🩺**

</div>
