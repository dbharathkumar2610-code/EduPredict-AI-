# ScholarPulse AI — Academic Early-Warning & What-If Studio

> Formerly **EduPredict AI**, redesigned with an **Editorial Daylight + Dark Mode** interface, a live **What-If Intervention Simulator**, **Shortest-Path Goal Seek**, **Bulk CSV Import/Export**, **Printable Report Cards**, and **Mentor Intervention Tracking**.

- **GitHub Pages App**: `https://dbharathkumar2610-code.github.io/EduPredict-AI-/` *(requires GitHub Repo **Settings → Pages → Source: GitHub Actions**)*
- **Vercel Deployment**: Connect this repo with **Root Directory** set to `frontend` (includes [vercel.json](frontend/vercel.json) SPA rewrites).

## What Changed & Next-Step Capabilities

- **New Identity & Editorial UI**: Replaced the dark-violet sidebar layout with **ScholarPulse AI**, featuring an Editorial Daylight default theme (warm alabaster canvas, slate ink, deep teal accents), an instant Dark Mode toggle, `Bricolage Grotesque` + `DM Sans` + `JetBrains Mono` typography, and URL-synced top navigation (`/`, `/students`, `/simulator`, `/support`, `/model`) backed by `frontend/vercel.json`.
- **What-If Intervention Lab (`/simulator`)**: Compare any existing student's baseline (or a custom scenario) against simulated improvements in internal marks, attendance, assignments, and daily study hours. Includes **Shortest-Path Goal Seek** (`Reach Average`, `Reach Good`, `Reach Excellent`) to find the minimum realistic changes needed to lift a student's tier.
- **Bulk CSV Cohort Workflows (`/students`)**: Upload or paste CSV rosters with instant client-side validation, import batches via `POST /api/students/batch`, sort by risk/metrics/confidence, export filtered predictions to CSV, and view responsive cards/tables without horizontal clipping.
- **Advisor Dossier & Printable Report Cards (`/support`)**: Triage flagged `Critical` and `Watch` students by root risk signals (`Attendance < 75%`, `Marks < 50%`, `Assignments < 50%`, `Study < 2 h/d`), update intervention status (`Open`, `In Progress`, `Monitoring`, `Resolved`), log advisor check-in notes, and print clean report cards.
- **Model Lab Diagnostics (`/model`)**: View feature importance without clipped labels, confusion matrix, per-class Precision/Recall/F1 metrics, and algorithm benchmarks (Random Forest vs. Gradient Boosting vs. Logistic Regression).
- **Resilient Live + Sandbox Engine**: Connects to the live Flask + scikit-learn API (`VITE_API_URL` or Render fallback) with automatic compatibility fallbacks and an optional **Instant Sandbox Mode**.

## Quick Start

### Backend (Flask + scikit-learn)

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

### Frontend (React + Vite + Tailwind)

```bash
cd frontend
npm install
npm run dev
```

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service and model health metadata |
| `GET` | `/api/students` | List students with live predictions and note counts |
| `POST` | `/api/students` | Create a single student record |
| `POST` | `/api/students/batch` | Bulk import up to 250 students in one transaction |
| `PUT` | `/api/students/<id>` | Update student metrics and intervention status |
| `PATCH` | `/api/students/<id>/status` | Update intervention status (`Open`, `In Progress`, `Monitoring`, `Resolved`) |
| `DELETE` | `/api/students/<id>` | Delete a student and associated mentor notes |
| `GET` | `/api/students/<id>/notes` | Fetch mentor check-in notes for a student |
| `POST` | `/api/students/<id>/notes` | Log an advisor check-in note and optional status update |
| `POST` | `/api/predict` | Single-student ML prediction without saving |
| `POST` | `/api/simulate` | Baseline vs. What-If comparison + Shortest-Path Goal Seek |
| `POST` | `/api/seed` | Seed 16 sample student records |
| `GET` | `/api/stats` | Cohort KPIs, distribution, bottlenecks, and scatter data |
| `GET` | `/api/model-info` | Model metrics, per-class report, confusion matrix, benchmarks |
