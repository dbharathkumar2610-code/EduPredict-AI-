import json
import sqlite3
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS
from train_model import FEATURES, LABELS, train

BASE = Path(__file__).parent
DB = BASE / "students.db"
MODEL_PATH, METRICS_PATH = BASE / "model" / "model.joblib", BASE / "model" / "metrics.json"
if not MODEL_PATH.exists():
    train()
model = joblib.load(MODEL_PATH)
metrics = json.loads(METRICS_PATH.read_text())

app = Flask(__name__)
CORS(app)

LIMITS = {
    "marks": (0, 100, "Marks"),
    "attendance": (0, 100, "Attendance"),
    "assignment": (0, 100, "Assignment score"),
    "study_hours": (0, 16, "Study hours"),
}
STATUSES = ("Open", "In Progress", "Monitoring", "Resolved")
TIER_ORDER = {label: i for i, label in enumerate(LABELS)}


def db():
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    c.execute("PRAGMA foreign_keys = ON")
    return c


def init_db():
    with db() as c:
        c.execute(
            """CREATE TABLE IF NOT EXISTS students(
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                roll_no TEXT,
                marks REAL,
                attendance REAL,
                assignment REAL,
                study_hours REAL,
                intervention_status TEXT DEFAULT 'Open',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )"""
        )
        cols = {r["name"] for r in c.execute("PRAGMA table_info(students)").fetchall()}
        if "intervention_status" not in cols:
            c.execute("ALTER TABLE students ADD COLUMN intervention_status TEXT DEFAULT 'Open'")
        c.execute(
            """CREATE TABLE IF NOT EXISTS mentor_notes(
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id INTEGER NOT NULL,
                author TEXT DEFAULT 'Advisor',
                note TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
            )"""
        )


init_db()


class ValidationError(Exception):
    pass


def clean(data, need_name=True):
    if not isinstance(data, dict):
        raise ValidationError("Send a JSON object.")
    out = {}
    name = str(data.get("name", "")).strip()
    if need_name and not name:
        raise ValidationError("Student name is required.")
    if len(name) > 80:
        raise ValidationError("Name must be 80 characters or fewer.")
    out["name"] = name
    out["roll_no"] = str(data.get("roll_no", "") or "").strip()[:30]
    status = str(data.get("intervention_status") or "Open").strip()
    out["intervention_status"] = status if status in STATUSES else "Open"
    for k, (lo, hi, label) in LIMITS.items():
        try:
            v = float(data.get(k))
        except (TypeError, ValueError):
            raise ValidationError(f"{label} must be a number.")
        if not lo <= v <= hi:
            raise ValidationError(f"{label} must be between {lo} and {hi}.")
        out[k] = round(v, 1)
    return out


def recommendations(s):
    r = []
    add = lambda p, t, d: r.append({"priority": p, "title": t, "detail": d})
    if s["attendance"] < 75:
        add(
            "high",
            "Raise attendance above 75%",
            f"Attendance is {s['attendance']:.1f}%. Missing classes is the fastest way to fall behind; aim for at least 85%.",
        )
    elif s["attendance"] < 85:
        add(
            "medium",
            "Keep attendance steady",
            f"At {s['attendance']:.1f}%, a few more attended classes would move this into the safe zone.",
        )
    if s["marks"] < 50:
        add(
            "high",
            "Rebuild core concepts",
            "Internal marks are below the pass line. Revisit fundamentals, attend doubt-clearing sessions and practise past papers weekly.",
        )
    elif s["marks"] < 70:
        add(
            "medium",
            "Target weak topics",
            "Review graded tests, list the three topics that lost the most marks and practise those first.",
        )
    if s["assignment"] < 60:
        add(
            "high" if s["assignment"] < 45 else "medium",
            "Submit assignments on time",
            f"Assignment score is {s['assignment']:.1f}%. Break each task into daily chunks and start early.",
        )
    if s["study_hours"] < 2:
        add(
            "high",
            "Build a daily study routine",
            f"{s['study_hours']:.1f} h/day is low. Start with 2 focused hours using 45-minute sessions and short breaks.",
        )
    elif s["study_hours"] < 3.5:
        add(
            "low",
            "Add one more focused hour",
            "A little more daily revision compounds quickly before exams.",
        )
    elif s["study_hours"] > 9:
        add(
            "low",
            "Protect your rest",
            "Very long study days reduce retention. Prioritise sleep and breaks.",
        )
    if not r:
        add(
            "low",
            "Keep going",
            "All indicators are strong. Try peer tutoring or advanced projects to deepen mastery.",
        )
    return r


def flags(s):
    return sum([s["attendance"] < 75, s["marks"] < 50, s["assignment"] < 50, s["study_hours"] < 2])


def predict_many(rows):
    if not rows:
        return []
    proba = model.predict_proba(pd.DataFrame(rows)[FEATURES])
    out = []
    for row, p in zip(rows, proba):
        probs = {c: round(float(v), 4) for c, v in zip(model.classes_, p)}
        label = max(probs, key=probs.get)
        support = (
            "Critical"
            if label == "At Risk"
            else ("Watch" if label == "Average" and flags(row) >= 2 else None)
        )
        out.append(
            {
                "prediction": label,
                "confidence": probs[label],
                "probabilities": {k: probs[k] for k in LABELS},
                "recommendations": recommendations(row),
                "support": support,
            }
        )
    return out


def serialize(rows, note_counts=None):
    rows = [dict(r) for r in rows]
    counts = note_counts or {}
    preds = predict_many(rows)
    out = []
    for r, p in zip(rows, preds):
        r["intervention_status"] = r.get("intervention_status") or "Open"
        r["notes_count"] = counts.get(r["id"], 0)
        out.append({**r, **p})
    return out


def get_note_counts(c):
    return {
        r["student_id"]: r["cnt"]
        for r in c.execute("SELECT student_id, COUNT(*) AS cnt FROM mentor_notes GROUP BY student_id").fetchall()
    }


def find_target_plan(base, target_tier):
    """Search realistic upward adjustments to reach at least target_tier with minimal effort."""
    target_idx = TIER_ORDER.get(target_tier, 2)
    base_pred = predict_many([base])[0]
    if TIER_ORDER[base_pred["prediction"]] >= target_idx:
        return {
            "achievable": True,
            "already_met": True,
            "target_tier": target_tier,
            "metrics": {k: base[k] for k in FEATURES},
            "result": base_pred,
            "effort_score": 0.0,
        }

    candidates = []
    seen = set()
    # Sample balanced combinations prioritizing actionable gains
    for dm in (0, 6, 12, 20, 30, 42):
        for da in (0, 8, 16, 24, 34):
            for das in (0, 8, 16, 26, 38):
                for ds in (0.0, 0.5, 1.5, 3.0, 4.5):
                    if dm == 0 and da == 0 and das == 0 and ds == 0:
                        continue
                    cand = {
                        "marks": round(min(96.0, base["marks"] + dm), 1),
                        "attendance": round(min(98.0, base["attendance"] + da), 1),
                        "assignment": round(min(96.0, base["assignment"] + das), 1),
                        "study_hours": round(min(9.0, base["study_hours"] + ds), 1),
                    }
                    key = tuple(cand[k] for k in FEATURES)
                    if key in seen:
                        continue
                    seen.add(key)
                    effort = (
                        (cand["marks"] - base["marks"]) * 1.15
                        + (cand["attendance"] - base["attendance"]) * 0.65
                        + (cand["assignment"] - base["assignment"]) * 0.85
                        + (cand["study_hours"] - base["study_hours"]) * 6.0
                    )
                    candidates.append((effort, cand))

    if not candidates:
        return {"achievable": False, "target_tier": target_tier}

    df = pd.DataFrame([c[1] for c in candidates])[FEATURES]
    probas = model.predict_proba(df)
    classes = list(model.classes_)

    best = None
    for (effort, cand), p in zip(candidates, probas):
        probs = {cls: round(float(val), 4) for cls, val in zip(classes, p)}
        pred_label = max(probs, key=probs.get)
        if TIER_ORDER[pred_label] >= target_idx:
            score = (effort, -probs.get(target_tier, probs[pred_label]))
            if best is None or score < best[0]:
                best = (score, effort, cand, probs, pred_label)

    if best is None:
        return {"achievable": False, "target_tier": target_tier}

    _, effort, cand, probs, pred_label = best
    support = (
        "Critical"
        if pred_label == "At Risk"
        else ("Watch" if pred_label == "Average" and flags(cand) >= 2 else None)
    )
    return {
        "achievable": True,
        "already_met": False,
        "target_tier": target_tier,
        "metrics": cand,
        "effort_score": round(float(effort), 1),
        "result": {
            "prediction": pred_label,
            "confidence": probs[pred_label],
            "probabilities": {k: probs[k] for k in LABELS},
            "recommendations": recommendations(cand),
            "support": support,
        },
    }


@app.errorhandler(ValidationError)
def _v(e):
    return jsonify(error=str(e)), 400


@app.errorhandler(404)
def _nf(e):
    return jsonify(error="Not found."), 404


@app.errorhandler(Exception)
def _err(e):
    app.logger.exception(e)
    return jsonify(error="Something went wrong on the server."), 500


@app.get("/api/health")
def health():
    return jsonify(
        status="ok",
        service="ScholarPulse AI",
        model=metrics.get("algorithm"),
        samples=metrics.get("samples"),
    )


@app.get("/api/students")
def list_students():
    with db() as c:
        counts = get_note_counts(c)
        rows = c.execute("SELECT * FROM students ORDER BY id DESC").fetchall()
        return jsonify(serialize(rows, counts))


@app.post("/api/students")
def add_student():
    d = clean(request.get_json(silent=True))
    with db() as c:
        cur = c.execute(
            "INSERT INTO students(name,roll_no,marks,attendance,assignment,study_hours,intervention_status) VALUES(?,?,?,?,?,?,?)",
            (
                d["name"],
                d["roll_no"],
                d["marks"],
                d["attendance"],
                d["assignment"],
                d["study_hours"],
                d["intervention_status"],
            ),
        )
        row = c.execute("SELECT * FROM students WHERE id=?", (cur.lastrowid,)).fetchone()
    return jsonify(serialize([row])[0]), 201


@app.post("/api/students/batch")
def add_students_batch():
    payload = request.get_json(silent=True) or {}
    items = payload.get("students") if isinstance(payload, dict) else payload
    if not isinstance(items, list) or not items:
        raise ValidationError("Provide a non-empty list of students.")
    if len(items) > 250:
        raise ValidationError("Batch import supports up to 250 students per upload.")
    cleaned = [clean(item) for item in items]
    with db() as c:
        ids = []
        for d in cleaned:
            cur = c.execute(
                "INSERT INTO students(name,roll_no,marks,attendance,assignment,study_hours,intervention_status) VALUES(?,?,?,?,?,?,?)",
                (
                    d["name"],
                    d["roll_no"],
                    d["marks"],
                    d["attendance"],
                    d["assignment"],
                    d["study_hours"],
                    d["intervention_status"],
                ),
            )
            ids.append(cur.lastrowid)
        placeholders = ",".join("?" for _ in ids)
        rows = c.execute(
            f"SELECT * FROM students WHERE id IN ({placeholders}) ORDER BY id DESC", ids
        ).fetchall()
    return jsonify(added=len(rows), students=serialize(rows)), 201


@app.put("/api/students/<int:sid>")
def update_student(sid):
    d = clean(request.get_json(silent=True))
    with db() as c:
        if not c.execute("SELECT 1 FROM students WHERE id=?", (sid,)).fetchone():
            return jsonify(error="Student not found."), 404
        c.execute(
            "UPDATE students SET name=?,roll_no=?,marks=?,attendance=?,assignment=?,study_hours=?,intervention_status=? WHERE id=?",
            (
                d["name"],
                d["roll_no"],
                d["marks"],
                d["attendance"],
                d["assignment"],
                d["study_hours"],
                d["intervention_status"],
                sid,
            ),
        )
        counts = get_note_counts(c)
        row = c.execute("SELECT * FROM students WHERE id=?", (sid,)).fetchone()
    return jsonify(serialize([row], counts)[0])


@app.patch("/api/students/<int:sid>/status")
def update_student_status(sid):
    data = request.get_json(silent=True) or {}
    status = str(data.get("status", "")).strip()
    if status not in STATUSES:
        raise ValidationError(f"Status must be one of: {', '.join(STATUSES)}.")
    with db() as c:
        if not c.execute("SELECT 1 FROM students WHERE id=?", (sid,)).fetchone():
            return jsonify(error="Student not found."), 404
        c.execute("UPDATE students SET intervention_status=? WHERE id=?", (status, sid))
        counts = get_note_counts(c)
        row = c.execute("SELECT * FROM students WHERE id=?", (sid,)).fetchone()
    return jsonify(serialize([row], counts)[0])


@app.delete("/api/students/<int:sid>")
def delete_student(sid):
    with db() as c:
        c.execute("DELETE FROM mentor_notes WHERE student_id=?", (sid,))
        n = c.execute("DELETE FROM students WHERE id=?", (sid,)).rowcount
    return (jsonify(ok=True), 200) if n else (jsonify(error="Student not found."), 404)


@app.get("/api/students/<int:sid>/notes")
def list_notes(sid):
    with db() as c:
        if not c.execute("SELECT 1 FROM students WHERE id=?", (sid,)).fetchone():
            return jsonify(error="Student not found."), 404
        notes = c.execute(
            "SELECT * FROM mentor_notes WHERE student_id=? ORDER BY id DESC", (sid,)
        ).fetchall()
    return jsonify([dict(n) for n in notes])


@app.post("/api/students/<int:sid>/notes")
def add_note(sid):
    data = request.get_json(silent=True) or {}
    note = str(data.get("note", "")).strip()
    if not note:
        raise ValidationError("Mentor note cannot be empty.")
    if len(note) > 600:
        raise ValidationError("Mentor note must be 600 characters or fewer.")
    author = str(data.get("author", "Advisor") or "Advisor").strip()[:50]
    status = data.get("status")
    if status is not None and status not in STATUSES:
        raise ValidationError(f"Status must be one of: {', '.join(STATUSES)}.")
    with db() as c:
        if not c.execute("SELECT 1 FROM students WHERE id=?", (sid,)).fetchone():
            return jsonify(error="Student not found."), 404
        cur = c.execute(
            "INSERT INTO mentor_notes(student_id, author, note) VALUES(?,?,?)",
            (sid, author, note),
        )
        if status:
            c.execute("UPDATE students SET intervention_status=? WHERE id=?", (status, sid))
        created = c.execute("SELECT * FROM mentor_notes WHERE id=?", (cur.lastrowid,)).fetchone()
    return jsonify(dict(created)), 201


@app.delete("/api/notes/<int:nid>")
def delete_note(nid):
    with db() as c:
        n = c.execute("DELETE FROM mentor_notes WHERE id=?", (nid,)).rowcount
    return (jsonify(ok=True), 200) if n else (jsonify(error="Note not found."), 404)


@app.post("/api/predict")
def predict():
    d = clean(request.get_json(silent=True), need_name=False)
    return jsonify(predict_many([d])[0])


@app.post("/api/simulate")
def simulate():
    payload = request.get_json(silent=True) or {}
    if not isinstance(payload, dict):
        raise ValidationError("Send a JSON object.")
    base = clean(payload.get("baseline") or payload, need_name=False)
    sim = clean(payload.get("simulated") or base, need_name=False)
    base_res, sim_res = predict_many([base, sim])

    target_tier = payload.get("target_tier")
    if target_tier is None:
        idx = TIER_ORDER[base_res["prediction"]]
        target_tier = LABELS[min(len(LABELS) - 1, idx + 1)]
    elif target_tier not in LABELS:
        raise ValidationError(f"target_tier must be one of: {', '.join(LABELS)}.")

    target_plan = find_target_plan(base, target_tier)
    deltas = {k: round(sim[k] - base[k], 1) for k in FEATURES}
    return jsonify(
        baseline=base_res,
        simulated=sim_res,
        deltas=deltas,
        tier_shift=TIER_ORDER[sim_res["prediction"]] - TIER_ORDER[base_res["prediction"]],
        target_plan=target_plan,
    )


@app.post("/api/seed")
def seed():
    names = [
        "Aarav Menon",
        "Diya Krishnan",
        "Karthik Raja",
        "Meera Nair",
        "Ishaan Verma",
        "Sanjana Iyer",
        "Rohan Das",
        "Ananya Pillai",
        "Vikram Singh",
        "Priya Sharma",
        "Arjun Reddy",
        "Nisha Patel",
        "Harini Subbu",
        "Tarun Kumar",
        "Lavanya Devi",
        "Siddharth Rao",
    ]
    sample = pd.read_csv(BASE / "data" / "students.csv").sample(len(names)).round(1)
    with db() as c:
        for i, (n, (_, r)) in enumerate(zip(names, sample.iterrows())):
            c.execute(
                "INSERT INTO students(name,roll_no,marks,attendance,assignment,study_hours,intervention_status) VALUES(?,?,?,?,?,?,?)",
                (n, f"CS{2025000 + i + 1}", r.marks, r.attendance, r.assignment, r.study_hours, "Open"),
            )
    return jsonify(ok=True, added=len(names)), 201


@app.get("/api/stats")
def stats():
    with db() as c:
        counts = get_note_counts(c)
        rows = serialize(c.execute("SELECT * FROM students ORDER BY id DESC").fetchall(), counts)
    dist = {l: 0 for l in LABELS}
    for r in rows:
        dist[r["prediction"]] += 1
    n = len(rows)
    avg = lambda rs, k: round(sum(r[k] for r in rs) / len(rs), 1) if rs else 0
    by_cat = [
        {"category": l, **{k: avg([r for r in rows if r["prediction"] == l], k) for k in FEATURES}}
        for l in LABELS
    ]
    flagged = [r for r in rows if r["support"]]
    bottlenecks = {
        "low_attendance": sum(1 for r in flagged if r["attendance"] < 75),
        "low_marks": sum(1 for r in flagged if r["marks"] < 50),
        "low_assignments": sum(1 for r in flagged if r["assignment"] < 50),
        "low_study_hours": sum(1 for r in flagged if r["study_hours"] < 2),
    }
    return jsonify(
        total=n,
        distribution=dist,
        at_risk=dist["At Risk"],
        needs_support=len(flagged),
        resolved_support=sum(1 for r in flagged if r["intervention_status"] == "Resolved"),
        bottlenecks=bottlenecks,
        averages={k: avg(rows, k) for k in FEATURES},
        by_category=by_cat,
        scatter=[
            {
                "name": r["name"],
                "marks": r["marks"],
                "study_hours": r["study_hours"],
                "attendance": r["attendance"],
                "category": r["prediction"],
            }
            for r in rows
        ],
        recent=rows[:5],
    )


@app.get("/api/model-info")
def model_info():
    return jsonify(metrics)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
