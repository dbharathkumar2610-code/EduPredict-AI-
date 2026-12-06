<div align="center">

<img src="docs/banner.svg" alt="EduPredict AI banner" width="100%"/>

<br/>

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-7c3aed?style=for-the-badge&logo=vercel&logoColor=white)](https://edupredict-ai-swart.vercel.app/)
[![API](https://img.shields.io/badge/REST_API-Render-4f46e5?style=for-the-badge&logo=render&logoColor=white)](https://edupredict-ai-lcvp.onrender.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=for-the-badge)](LICENSE)

![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-R3F-black?logo=threedotjs)
![Flask](https://img.shields.io/badge/Flask-3-000000?logo=flask)
![scikit-learn](https://img.shields.io/badge/scikit--learn-ML-f7931e?logo=scikitlearn&logoColor=white)
![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088ff?logo=githubactions&logoColor=white)

### [Try the live app](https://edupredict-ai-swart.vercel.app/) &nbsp;|&nbsp; [Explore the API](https://edupredict-ai-lcvp.onrender.com/api/model-info)

<sub>The backend runs on a free Render instance and sleeps when idle. The first request can take 30 to 60 seconds to wake it.</sub>

</div>

---

## Why EduPredict AI?

Teachers usually notice a struggling student after the exam. EduPredict AI looks at four everyday signals (marks, attendance, assignment scores and daily study hours) and predicts where each student is heading **while there is still time to help**.

| | |
|---|---|
| **Predict** | A trained Random Forest classifies each student as Excellent, Good, Average or At Risk |
| **Explain** | Confidence score, per-class probabilities and plain-language recommendations |
| **Prioritise** | A support list ranks students as Critical or Watch |
| **Monitor** | Dashboard with live statistics and charts across the whole class |

## Features

- **Genuine ML**: every prediction is computed live by a scikit-learn model. Nothing is hardcoded.
- **Student records**: add, edit, delete, search and filter (SQLite).
- **Confidence and analytics**: probability bars, pie, bar and scatter charts.
- **Personalised recommendations**: prioritised actions based on each student's own numbers.
- **Academic support list**: Critical (predicted At Risk) and Watch (Average with two or more warning signs).
- **Model insights page**: accuracy, cross-validation, feature importance, confusion matrix and the training steps.
- **Premium UI**: dark navy and violet glassmorphism, 3D hero (React Three Fiber), Framer Motion transitions, responsive sidebar, loading, error and empty states.
- **Validated input**: client-side and server-side range checks with clear error messages.

## Architecture

```mermaid
flowchart LR
    U([Teacher / Student]) --> F[React + Vite<br/>Tailwind · Framer Motion · R3F]
    F -- REST / JSON --> A[Flask API<br/>validation · recommendations]
    A --> M[(Random Forest<br/>model.joblib)]
    A --> D[(SQLite<br/>students.db)]
    T[train_model.py] -- trains and saves --> M
    classDef n fill:#1a1050,stroke:#7c3aed,color:#fff
    class F,A,M,D,T n
```

## The machine learning model

| Step | What happens |
|---|---|
| 1. Data | 4,000 synthetic students. A hidden "ability" drives all four features so they correlate like a real class, then Gaussian noise is added. |
| 2. Labels | Weighted score (50% marks, 20% attendance, 20% assignments, 10% study hours, plus noise) cut into four classes. Noise makes classes overlap, so accuracy is realistic. |
| 3. Split | 80/20 stratified train/test split. |
| 4. Model | `RandomForestClassifier`: 300 trees, max depth 12, balanced class weights. |
| 5. Evaluate | Held-out test set plus 5-fold cross-validation. |
| 6. Serve | Flask loads `model.joblib` and uses `predict_proba`. Confidence is the winning class probability. |

| Metric | Result |
|---|---|
| Test accuracy | **78.1%** |
| 5-fold CV accuracy | **79.0% ± 1.7%** |
| Macro F1 | **78.0%** |
| Most influential feature | Internal marks (about 50%), then assignments (20%), attendance (16%), study hours (14%) |

> **Note on data:** the dataset is synthetic because real student records are private. To use real data, replace `make_dataset()` in `backend/train_model.py` with `pd.read_csv(...)` using the columns `marks, attendance, assignment, study_hours, performance`, then retrain.

## Quick start

Requirements: Python 3.10+ and Node.js 18+.

```bash
git clone https://github.com/Phantom-dcode/EduPredict-AI.git
cd EduPredict-AI
```

**Backend** (terminal 1)
```bash
cd backend
python -m venv venv && source venv/bin/activate     # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py                                       # http://127.0.0.1:5000 (trains the model on first run)
```

**Frontend** (terminal 2)
```bash
cd frontend
npm install
npm run dev                                         # http://localhost:5173
```

Open the app and click **Load sample students** to explore with data.

## API reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/students` | List students with live predictions |
| `POST` | `/api/students` | Create a student |
| `PUT` | `/api/students/<id>` | Update a student |
| `DELETE` | `/api/students/<id>` | Delete a student |
| `POST` | `/api/predict` | Predict without saving |
| `GET` | `/api/stats` | Dashboard analytics |
| `GET` | `/api/model-info` | Training metrics |
| `POST` | `/api/seed` | Add 16 sample students |

Example:
```bash
curl -X POST https://edupredict-ai-lcvp.onrender.com/api/predict \
  -H "Content-Type: application/json" \
  -d '{"marks": 82, "attendance": 91, "assignment": 78, "study_hours": 4.5}'
```

## Deployment

| Part | Platform | Settings |
|---|---|---|
| Frontend | Vercel | Root directory `frontend`, env var `VITE_API_URL` = your backend URL (no trailing slash) |
| Backend | Render | `render.yaml` included: build `pip install -r requirements.txt && python train_model.py`, start `gunicorn app:app` |

> Render's free tier has an ephemeral disk, so SQLite records reset on redeploy or restart. For permanent storage, swap SQLite for a managed Postgres database.

## Project structure

```
EduPredict-AI/
├── backend/
│   ├── app.py               # Flask API: validation, CRUD, prediction, stats
│   ├── train_model.py       # data generation, training, evaluation
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # Hero3D, shared UI (forms, modals, result panel)
│   │   ├── pages/           # Dashboard, Students, Predict, Support, Model
│   │   ├── api.js           # API client
│   │   └── App.jsx          # layout, navigation, toasts
│   └── vercel.json
├── docs/banner.svg
├── .github/workflows/ci.yml # trains model + builds frontend on every push
└── render.yaml
```

## Roadmap

- [x] Live ML prediction with confidence
- [x] CRUD, dashboard, support list, model insights
- [x] CI, Vercel and Render deployment
- [ ] Authentication (teacher and student roles)
- [ ] CSV bulk import and export
- [ ] PDF student report cards
- [ ] Persistent Postgres database
- [ ] Trend tracking across semesters
- [ ] Model comparison (Gradient Boosting, Logistic Regression)

## Contributing

Pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Author

**Løgesh**: [GitHub](https://github.com/Phantom-dcode) · [LinkedIn](https://linkedin.com/in/logesh-kumar-7a2a2535b)

If this project helped you, consider giving it a star.

## License

[MIT](LICENSE)
