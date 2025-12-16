# Hybrid CNN–Transformer Approach for Enhanced Facial Skin Disease Classification

## 🧩 Overview
This project introduces a **hybrid deep learning model** combining:
- **EfficientNet-B3 (CNN)** for hierarchical feature extraction
- **Swin Transformer–Tiny (Transformer)** for contextual understanding  
using **transfer learning** and **ensembling** to achieve **85–95% accuracy** on facial skin disease datasets.

It is deployed with a **FastAPI backend** and a **React.js + Tailwind frontend** to provide **real-time diagnostic assistance**.

---

## 🚀 Features
- Hybrid CNN + Transformer model with weighted ensembling  
- Real-time classification for multiple skin diseases  
- Integrated chatbot (Gemini or OpenAI API) for clinical guidance  
- Automated PDF/Excel diagnostic reports  
- Cloud-based storage via **Firebase / AWS S3**  
- Interactive dashboard for doctors and patients  

---

## 🧱 Tech Stack
**Backend:** Python, FastAPI, PyTorch, Scikit-learn  
**Frontend:** React.js, Tailwind CSS  
**Deployment:** AWS EC2 / Firebase Hosting  
**Database:** Firebase Firestore or MongoDB  
**Storage:** AWS S3 or Firebase Storage  

---

## 🧠 Model Pipeline
1. **Preprocessing:** Resize → Normalize → Augment  
2. **Feature Extraction:** EfficientNet-B3 (transfer learned on ImageNet)  
3. **Context Learning:** Swin Transformer-Tiny for spatial attention  
4. **Ensembling:** Weighted average or stacking of CNN + Transformer outputs  
5. **Classification:** Softmax layer for multi-class prediction  

---

## ⚙️ Setup Instructions

### 🔹 Backend Setup
```bash
# from project root
python -m venv backend/venv
# Windows
backend\venv\Scripts\activate
# macOS/Linux
# source backend/venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

Alternatively, if you prefer running from the backend folder:

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

### 🔹 Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

Set the API URL if your backend runs on a non-default host/port:

```bash
# in frontend/.env.local
VITE_API_URL=http://127.0.0.1:8000
```

---

## 📦 Project Structure
```
hybrid-skin-disease-classifier/
├── backend/
│   ├── main.py                # FastAPI server
│   ├── inference.py           # Model loading and prediction logic
│   ├── requirements.txt       # Backend dependencies
│   └── utils.py               # Helper functions
│
├── frontend/
│   ├── index.html
│   ├── src/
│   │   ├── main.jsx           # React entry
│   │   ├── App.jsx            # Main React component
│   │   ├── index.css          # Tailwind styles
│   │   ├── components/        # Upload form, dashboard, chatbot UI
│   │   └── services/api.js    # API integration with FastAPI
│   ├── package.json           # Frontend dependencies
│   ├── postcss.config.js
│   └── tailwind.config.js
│
├── models/
│   ├── efficientnet_b3.pt     # CNN model weights (transfer learned)
│   ├── swin_transformer_tiny.pt # Transformer weights
│   └── ensemble_model.py      # Weighted ensemble logic (placeholder)
│
├── data/
│   ├── raw/                   # Raw dataset (DermNet, HAM10000, etc.)
│   ├── processed/             # Preprocessed images
│   └── classes.txt            # List of disease categories
│
├── notebooks/
│   ├── preprocessing.ipynb    # Image augmentation & normalization
│   ├── training.ipynb         # Model training pipeline
│   └── evaluation.ipynb       # Accuracy, confusion matrix, AUC
│
├── docs/
│   ├── README.md
│   └── architecture_diagram.png
│
├── .gitignore
└── README.md
```

---

## 🔐 Environment Variables
Create a `.env` file in `backend/` if needed:
- `MODEL_DIR`: path to models folder
- `CLASSES_FILE`: path to classes.txt
- `MOCK_INFERENCE`: set to 1 to enable dummy predictions when weights are missing
- `STORAGE_PROVIDER`: s3 or firebase

---

## 📈 Evaluation
- Accuracy, Precision/Recall, F1-score
- Confusion Matrix, ROC-AUC per class
- Calibration curve

---

## 🗺️ Roadmap
- Add Grad-CAM visualizations
- Add active learning loop for clinician feedback
- Add mobile PWA packaging

---

## 📝 License
MIT
