# EduPredict AI – Student Performance Intelligence System

A full-stack web app that predicts student performance (**Excellent / Good / Average / At Risk**) with a real, trained scikit-learn model, then explains the result with confidence scores, analytics and personalised recommendations.

## Features
- Student records: add, edit, delete, search, filter (SQLite storage)
- Live ML prediction from marks, attendance, assignment score and study hours
- Confidence score plus per-class probabilities
- Academic support list (Critical / Watch) with rule-based, personalised recommendations
- Dashboard: stat counters, pie / bar / scatter charts, 3D hero (React Three Fiber), glassmorphism UI, Framer Motion transitions
- Model insights page: accuracy, cross-validation, feature importance, confusion matrix
- Input validation on both client and server, error / loading / empty states

## Tech stack
React 18 + Vite · Tailwind CSS · Framer Motion · Recharts · Three.js / React Three Fiber · Flask · scikit-learn · pandas · NumPy · SQLite

## Project structure
```
edupredict-ai/
├── backend/
│   ├── app.py            # Flask REST API (validation, prediction, CRUD, stats)
│   ├── train_model.py    # dataset generation + Random Forest training + metrics
│   ├── requirements.txt
│   ├── data/             # students.csv (created on first run)
│   └── model/            # model.joblib, metrics.json (created on first run)
└── frontend/
    ├── src/ (App.jsx, api.js, components/, pages/)
    └── package.json, vite.config.js, tailwind.config.js
```

## Installation and running
Requirements: Python 3.10+, Node.js 18+.

**1. Backend** (terminal 1)
```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python train_model.py           # optional: app.py trains automatically if no model exists
python app.py                   # http://127.0.0.1:5000
```

**2. Frontend** (terminal 2)
```bash
cd frontend
npm install
npm run dev                     # http://localhost:5173
```
Open http://localhost:5173. On the Dashboard or Students page, click **Load sample students** to try it immediately.

## How the model is trained
1. **Dataset** – `train_model.py` generates 4,000 synthetic students. A hidden "ability" variable drives marks, attendance, assignments and study hours, so the features correlate like in a real class. Gaussian noise is added.
2. **Labels** – a weighted score (50% marks, 20% attendance, 20% assignments, 10% study hours, plus noise) is cut into four classes. Because of the noise, classes overlap and the model cannot score 100%.
3. **Split** – 80/20 stratified train/test split.
4. **Model** – `RandomForestClassifier` (300 trees, depth 12, balanced class weights).
5. **Evaluation** – test accuracy ≈ 78%, 5-fold CV ≈ 79%, plus confusion matrix and feature importance (saved to `model/metrics.json`).
6. **Serving** – Flask loads `model.joblib`; every prediction (and every row in the student table) is computed live with `predict_proba`. Nothing is hardcoded.

**Using real data:** replace `make_dataset()` in `train_model.py` with `pd.read_csv("your_file.csv")` containing the columns `marks, attendance, assignment, study_hours, performance`, then rerun `python train_model.py`.

## API
| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/api/students` | list / create |
| PUT/DELETE | `/api/students/<id>` | update / delete |
| POST | `/api/predict` | predict without saving |
| GET | `/api/stats` | dashboard analytics |
| GET | `/api/model-info` | training metrics |
| POST | `/api/seed` | add 16 sample students |

## Demo tips
- Predict page: try (90, 95, 92, 6) vs (40, 60, 35, 1) and compare recommendations.
- Support list: shows who needs help and why.
- Model insights: walk through the training process during your viva.
