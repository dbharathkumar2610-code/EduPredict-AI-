import json, sqlite3
from pathlib import Path
import joblib, pandas as pd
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

LIMITS = {"marks": (0, 100, "Marks"), "attendance": (0, 100, "Attendance"),
          "assignment": (0, 100, "Assignment score"), "study_hours": (0, 16, "Study hours")}


def db():
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    return c


with db() as c:
    c.execute("""CREATE TABLE IF NOT EXISTS students(id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL, roll_no TEXT, marks REAL, attendance REAL, assignment REAL,
        study_hours REAL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)""")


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
    out["name"], out["roll_no"] = name, str(data.get("roll_no", "") or "").strip()[:30]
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
        add("high", "Raise attendance above 75%", f"Attendance is {s['attendance']:.0f}%. Missing classes is the fastest way to fall behind; aim for at least 85%.")
    elif s["attendance"] < 85:
        add("medium", "Keep attendance steady", f"At {s['attendance']:.0f}%, a few more attended classes would move this into the safe zone.")
    if s["marks"] < 50:
        add("high", "Rebuild core concepts", "Internal marks are below the pass line. Revisit fundamentals, attend doubt-clearing sessions and practise past papers weekly.")
    elif s["marks"] < 70:
        add("medium", "Target weak topics", "Review graded tests, list the three topics that lost the most marks and practise those first.")
    if s["assignment"] < 60:
        add("high" if s["assignment"] < 45 else "medium", "Submit assignments on time", f"Assignment score is {s['assignment']:.0f}%. Break each task into daily chunks and start early.")
    if s["study_hours"] < 2:
        add("high", "Build a daily study routine", f"{s['study_hours']:.1f} h/day is low. Start with 2 focused hours using 45-minute sessions and short breaks.")
    elif s["study_hours"] < 3.5:
        add("low", "Add one more focused hour", "A little more daily revision compounds quickly before exams.")
    elif s["study_hours"] > 9:
        add("low", "Protect your rest", "Very long study days reduce retention. Prioritise sleep and breaks.")
    if not r:
        add("low", "Keep going", "All indicators are strong. Try peer tutoring or advanced projects to deepen mastery.")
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
        support = "Critical" if label == "At Risk" else ("Watch" if label == "Average" and flags(row) >= 2 else None)
        out.append({"prediction": label, "confidence": probs[label],
                    "probabilities": {k: probs[k] for k in LABELS},
                    "recommendations": recommendations(row), "support": support})
    return out


def serialize(rows):
    rows = [dict(r) for r in rows]
    return [{**r, **p} for r, p in zip(rows, predict_many(rows))]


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


@app.get("/api/students")
def list_students():
    with db() as c:
        return jsonify(serialize(c.execute("SELECT * FROM students ORDER BY id DESC").fetchall()))


@app.post("/api/students")
def add_student():
    d = clean(request.get_json(silent=True))
    with db() as c:
        cur = c.execute("INSERT INTO students(name,roll_no,marks,attendance,assignment,study_hours) VALUES(?,?,?,?,?,?)",
                        (d["name"], d["roll_no"], d["marks"], d["attendance"], d["assignment"], d["study_hours"]))
        row = c.execute("SELECT * FROM students WHERE id=?", (cur.lastrowid,)).fetchone()
    return jsonify(serialize([row])[0]), 201


@app.put("/api/students/<int:sid>")
def update_student(sid):
    d = clean(request.get_json(silent=True))
    with db() as c:
        if not c.execute("SELECT 1 FROM students WHERE id=?", (sid,)).fetchone():
            return jsonify(error="Student not found."), 404
        c.execute("UPDATE students SET name=?,roll_no=?,marks=?,attendance=?,assignment=?,study_hours=? WHERE id=?",
                  (d["name"], d["roll_no"], d["marks"], d["attendance"], d["assignment"], d["study_hours"], sid))
        row = c.execute("SELECT * FROM students WHERE id=?", (sid,)).fetchone()
    return jsonify(serialize([row])[0])


@app.delete("/api/students/<int:sid>")
def delete_student(sid):
    with db() as c:
        n = c.execute("DELETE FROM students WHERE id=?", (sid,)).rowcount
    return (jsonify(ok=True), 200) if n else (jsonify(error="Student not found."), 404)


@app.post("/api/predict")
def predict():
    d = clean(request.get_json(silent=True), need_name=False)
    return jsonify(predict_many([d])[0])


@app.post("/api/seed")
def seed():
    names = ["Aarav Menon", "Diya Krishnan", "Karthik Raja", "Meera Nair", "Ishaan Verma", "Sanjana Iyer",
             "Rohan Das", "Ananya Pillai", "Vikram Singh", "Priya Sharma", "Arjun Reddy", "Nisha Patel",
             "Harini Subbu", "Tarun Kumar", "Lavanya Devi", "Siddharth Rao"]
    sample = pd.read_csv(BASE / "data" / "students.csv").sample(len(names)).round(1)
    with db() as c:
        for i, (n, (_, r)) in enumerate(zip(names, sample.iterrows())):
            c.execute("INSERT INTO students(name,roll_no,marks,attendance,assignment,study_hours) VALUES(?,?,?,?,?,?)",
                      (n, f"CS{2025000 + i + 1}", r.marks, r.attendance, r.assignment, r.study_hours))
    return jsonify(ok=True, added=len(names)), 201


@app.get("/api/stats")
def stats():
    with db() as c:
        rows = serialize(c.execute("SELECT * FROM students").fetchall())
    dist = {l: 0 for l in LABELS}
    for r in rows:
        dist[r["prediction"]] += 1
    n = len(rows)
    avg = lambda rs, k: round(sum(r[k] for r in rs) / len(rs), 1) if rs else 0
    by_cat = [{"category": l, **{k: avg([r for r in rows if r["prediction"] == l], k) for k in FEATURES}} for l in LABELS]
    return jsonify(total=n, distribution=dist, at_risk=dist["At Risk"],
                   needs_support=sum(1 for r in rows if r["support"]),
                   averages={k: avg(rows, k) for k in FEATURES}, by_category=by_cat,
                   scatter=[{"name": r["name"], "marks": r["marks"], "study_hours": r["study_hours"], "category": r["prediction"]} for r in rows],
                   recent=rows[:5])


@app.get("/api/model-info")
def model_info():
    return jsonify(metrics)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
