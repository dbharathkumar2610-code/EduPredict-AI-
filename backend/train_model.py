"""Builds the dataset, trains the Random Forest, benchmarks alternatives, and saves model + metrics.
Run:  python train_model.py
"""
import json
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

BASE = Path(__file__).parent
FEATURES = ["marks", "attendance", "assignment", "study_hours"]
LABELS = ["At Risk", "Average", "Good", "Excellent"]


def make_dataset(n=4000, seed=42):
    """Synthetic cohort. A hidden 'ability' drives all four inputs (they are correlated,
    as in real classrooms). The final outcome is a weighted blend plus random noise, so
    classes overlap and the model has to genuinely learn the pattern (no perfect score)."""
    r = np.random.default_rng(seed)
    ability = r.normal(0, 1, n)
    marks = np.clip(62 + 13 * ability + r.normal(0, 8, n), 10, 100)
    attendance = np.clip(80 + 9 * ability + r.normal(0, 9, n), 30, 100)
    assignment = np.clip(66 + 11 * ability + r.normal(0, 10, n), 0, 100)
    study = np.clip(3.5 + 1.6 * ability + r.normal(0, 1.2, n), 0, 12)
    outcome = (
        0.5 * marks
        + 0.2 * attendance
        + 0.2 * assignment
        + 0.1 * (study / 12 * 100)
        + r.normal(0, 3.5, n)
    )
    label = np.select([outcome < 55, outcome < 68, outcome < 79], LABELS[:3], default="Excellent")
    df = pd.DataFrame(
        {"marks": marks, "attendance": attendance, "assignment": assignment, "study_hours": study}
    ).round(1)
    df["performance"] = label
    return df


def train():
    (BASE / "data").mkdir(exist_ok=True)
    (BASE / "model").mkdir(exist_ok=True)
    df = make_dataset()
    df.to_csv(BASE / "data" / "students.csv", index=False)
    X, y = df[FEATURES], df["performance"]
    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, stratify=y, random_state=7)

    clf = RandomForestClassifier(
        n_estimators=300, max_depth=12, min_samples_leaf=3, class_weight="balanced", random_state=7, n_jobs=-1
    )
    clf.fit(Xtr, ytr)
    pred = clf.predict(Xte)
    cv = cross_val_score(clf, X, y, cv=StratifiedKFold(5, shuffle=True, random_state=7))

    candidates = [
        ("Random Forest (300 trees)", clf),
        ("Gradient Boosting", GradientBoostingClassifier(random_state=7)),
        ("Logistic Regression", make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000, random_state=7))),
    ]
    benchmarks = []
    for name, est in candidates:
        if est is not clf:
            est.fit(Xtr, ytr)
        p = est.predict(Xte)
        benchmarks.append(
            {
                "name": name,
                "accuracy": round(accuracy_score(yte, p), 4),
                "f1_macro": round(f1_score(yte, p, average="macro"), 4),
                "active": est is clf,
            }
        )

    metrics = {
        "algorithm": "Random Forest (300 trees)",
        "samples": int(len(df)),
        "train_size": int(len(Xtr)),
        "test_size": int(len(Xte)),
        "accuracy": round(accuracy_score(yte, pred), 4),
        "f1_macro": round(f1_score(yte, pred, average="macro"), 4),
        "cv_mean": round(cv.mean(), 4),
        "cv_std": round(cv.std(), 4),
        "feature_importance": {f: round(float(v), 4) for f, v in zip(FEATURES, clf.feature_importances_)},
        "class_distribution": y.value_counts().to_dict(),
        "labels": LABELS,
        "confusion_matrix": confusion_matrix(yte, pred, labels=LABELS).tolist(),
        "report": classification_report(yte, pred, output_dict=True, zero_division=0),
        "benchmarks": benchmarks,
    }
    joblib.dump(clf, BASE / "model" / "model.joblib")
    (BASE / "model" / "metrics.json").write_text(json.dumps(metrics, indent=2))
    print(
        f"Trained on {len(Xtr)} rows | test accuracy {metrics['accuracy']:.1%} | 5-fold CV {cv.mean():.1%} ± {cv.std():.1%}"
    )
    return metrics


if __name__ == "__main__":
    train()
