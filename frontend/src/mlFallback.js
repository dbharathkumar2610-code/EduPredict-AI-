export const FEATURES = ["marks", "attendance", "assignment", "study_hours"];
export const LABELS = ["At Risk", "Average", "Good", "Excellent"];
export const TIER_ORDER = { "At Risk": 0, Average: 1, Good: 2, Excellent: 3 };

export const LIMITS = {
  marks: { min: 0, max: 100, step: 1, label: "Internal marks (%)" },
  attendance: { min: 0, max: 100, step: 1, label: "Attendance (%)" },
  assignment: { min: 0, max: 100, step: 1, label: "Assignment score (%)" },
  study_hours: { min: 0, max: 16, step: 0.5, label: "Study hours per day" },
};

export const SAMPLE_COHORT = [
  { name: "Aarav Menon", roll_no: "CS2025001", marks: 84, attendance: 92, assignment: 88, study_hours: 5.5 },
  { name: "Diya Krishnan", roll_no: "CS2025002", marks: 73, attendance: 85, assignment: 76, study_hours: 4.0 },
  { name: "Karthik Raja", roll_no: "CS2025003", marks: 44, attendance: 64, assignment: 49, study_hours: 1.5 },
  { name: "Meera Nair", roll_no: "CS2025004", marks: 39, attendance: 58, assignment: 42, study_hours: 1.0 },
  { name: "Ishaan Verma", roll_no: "CS2025005", marks: 58, attendance: 78, assignment: 63, study_hours: 2.5 },
  { name: "Sanjana Iyer", roll_no: "CS2025006", marks: 88, attendance: 95, assignment: 91, study_hours: 6.5 },
  { name: "Rohan Das", roll_no: "CS2025007", marks: 52, attendance: 71, assignment: 54, study_hours: 1.5 },
  { name: "Ananya Pillai", roll_no: "CS2025008", marks: 68, attendance: 82, assignment: 74, study_hours: 3.5 },
  { name: "Vikram Singh", roll_no: "CS2025009", marks: 46, attendance: 69, assignment: 48, study_hours: 1.5 },
  { name: "Priya Sharma", roll_no: "CS2025010", marks: 77, attendance: 89, assignment: 81, study_hours: 4.5 },
  { name: "Arjun Reddy", roll_no: "CS2025011", marks: 61, attendance: 74, assignment: 66, study_hours: 2.0 },
  { name: "Nisha Patel", roll_no: "CS2025012", marks: 41, attendance: 62, assignment: 45, study_hours: 1.5 },
  { name: "Harini Subbu", roll_no: "CS2025013", marks: 79, attendance: 91, assignment: 84, study_hours: 5.0 },
  { name: "Tarun Kumar", roll_no: "CS2025014", marks: 55, attendance: 72, assignment: 58, study_hours: 2.0 },
  { name: "Lavanya Devi", roll_no: "CS2025015", marks: 91, attendance: 96, assignment: 94, study_hours: 7.0 },
  { name: "Siddharth Rao", roll_no: "CS2025016", marks: 62, attendance: 73, assignment: 60, study_hours: 1.5 },
];

export const SAMPLE_MODEL_INFO = {
  algorithm: "Random Forest (300 trees)",
  samples: 4000,
  train_size: 3200,
  test_size: 800,
  accuracy: 0.7738,
  f1_macro: 0.7716,
  cv_mean: 0.794,
  cv_std: 0.0129,
  feature_importance: { marks: 0.4991, attendance: 0.1581, assignment: 0.2049, study_hours: 0.1379 },
  class_distribution: { Average: 1524, "At Risk": 1080, Good: 960, Excellent: 436 },
  labels: ["At Risk", "Average", "Good", "Excellent"],
  confusion_matrix: [
    [182, 34, 0, 0],
    [27, 233, 45, 0],
    [0, 34, 137, 21],
    [0, 0, 20, 67],
  ],
  report: {
    "At Risk": { precision: 0.8708, recall: 0.8426, "f1-score": 0.8565, support: 216 },
    Average: { precision: 0.7741, recall: 0.7639, "f1-score": 0.769, support: 305 },
    Good: { precision: 0.6782, recall: 0.7135, "f1-score": 0.6954, support: 192 },
    Excellent: { precision: 0.7614, recall: 0.7701, "f1-score": 0.7657, support: 87 },
  },
  benchmarks: [
    { name: "Random Forest (300 trees)", accuracy: 0.7738, f1_macro: 0.7716, active: true },
    { name: "Gradient Boosting", accuracy: 0.768, f1_macro: 0.764, active: false },
    { name: "Logistic Regression", accuracy: 0.742, f1_macro: 0.731, active: false },
  ],
};

export function countFlags(s) {
  return [
    Number(s.attendance) < 75,
    Number(s.marks) < 50,
    Number(s.assignment) < 50,
    Number(s.study_hours) < 2,
  ].filter(Boolean).length;
}

export function buildRecommendations(s) {
  const r = [];
  const add = (priority, title, detail) => r.push({ priority, title, detail });
  if (s.attendance < 75) {
    add("high", "Raise attendance above 75%", `Attendance is ${s.attendance.toFixed(1)}%. Missing classes is the fastest way to fall behind; aim for at least 85%.`);
  } else if (s.attendance < 85) {
    add("medium", "Keep attendance steady", `At ${s.attendance.toFixed(1)}%, a few more attended classes would move this into the safe zone.`);
  }
  if (s.marks < 50) {
    add("high", "Rebuild core concepts", "Internal marks are below the pass line. Revisit fundamentals, attend doubt-clearing sessions and practise past papers weekly.");
  } else if (s.marks < 70) {
    add("medium", "Target weak topics", "Review graded tests, list the three topics that lost the most marks and practise those first.");
  }
  if (s.assignment < 60) {
    add(s.assignment < 45 ? "high" : "medium", "Submit assignments on time", `Assignment score is ${s.assignment.toFixed(1)}%. Break each task into daily chunks and start early.`);
  }
  if (s.study_hours < 2) {
    add("high", "Build a daily study routine", `${s.study_hours.toFixed(1)} h/day is low. Start with 2 focused hours using 45-minute sessions and short breaks.`);
  } else if (s.study_hours < 3.5) {
    add("low", "Add one more focused hour", "A little more daily revision compounds quickly before exams.");
  } else if (s.study_hours > 9) {
    add("low", "Protect your rest", "Very long study days reduce retention. Prioritise sleep and breaks.");
  }
  if (r.length === 0) {
    add("low", "Keep going", "All indicators are strong. Try peer tutoring or advanced projects to deepen mastery.");
  }
  return r;
}

/**
 * Local calibrated scoring mirror used ONLY in Sandbox Mode (when live Render API is offline).
 */
export function localPredict(raw) {
  const s = {
    marks: Number(raw.marks),
    attendance: Number(raw.attendance),
    assignment: Number(raw.assignment),
    study_hours: Number(raw.study_hours),
  };
  const outcome = 0.5 * s.marks + 0.2 * s.attendance + 0.2 * s.assignment + 0.1 * ((s.study_hours / 12) * 100);
  const centers = { "At Risk": 44, Average: 61.5, Good: 73.5, Excellent: 86 };
  const weights = {};
  let total = 0;
  for (const label of LABELS) {
    const dist = Math.abs(outcome - centers[label]);
    const w = Math.exp(-(dist * dist) / (2 * 64));
    weights[label] = w;
    total += w;
  }
  const probabilities = {};
  for (const label of LABELS) {
    probabilities[label] = Number((weights[label] / total).toFixed(4));
  }
  const prediction = Object.keys(probabilities).reduce((a, b) => (probabilities[a] >= probabilities[b] ? a : b));
  const support =
    prediction === "At Risk" ? "Critical" : prediction === "Average" && countFlags(s) >= 2 ? "Watch" : null;
  return {
    prediction,
    confidence: probabilities[prediction],
    probabilities,
    recommendations: buildRecommendations(s),
    support,
  };
}

export function buildCandidateSteps(base) {
  const list = [];
  const seen = new Set();
  const markDeltas = [0, 6, 12, 20, 30, 42];
  const attDeltas = [0, 8, 16, 24, 34];
  const assnDeltas = [0, 8, 16, 26, 38];
  const studyDeltas = [0, 0.5, 1.5, 3.0, 4.5];

  const pushCand = (cand) => {
    const key = `${cand.marks}|${cand.attendance}|${cand.assignment}|${cand.study_hours}`;
    if (seen.has(key)) return;
    seen.add(key);
    const effort =
      (cand.marks - base.marks) * 1.15 +
      (cand.attendance - base.attendance) * 0.65 +
      (cand.assignment - base.assignment) * 0.85 +
      (cand.study_hours - base.study_hours) * 6.0;
    list.push({ effort: Number(effort.toFixed(1)), metrics: cand });
  };

  for (const dm of markDeltas) {
    for (const da of attDeltas) {
      for (const das of assnDeltas) {
        for (const ds of studyDeltas) {
          if (dm === 0 && da === 0 && das === 0 && ds === 0) continue;
          pushCand({
            marks: Number(Math.min(96, base.marks + dm).toFixed(1)),
            attendance: Number(Math.min(98, base.attendance + da).toFixed(1)),
            assignment: Number(Math.min(96, base.assignment + das).toFixed(1)),
            study_hours: Number(Math.min(9, base.study_hours + ds).toFixed(1)),
          });
        }
      }
    }
  }

  // Ensure high-tier anchor targets exist even for very low baselines
  [
    { marks: Math.max(base.marks, 84), attendance: Math.max(base.attendance, 90), assignment: Math.max(base.assignment, 84), study_hours: Math.max(base.study_hours, 5.5) },
    { marks: Math.max(base.marks, 90), attendance: Math.max(base.attendance, 94), assignment: Math.max(base.assignment, 90), study_hours: Math.max(base.study_hours, 6.5) },
    { marks: Math.max(base.marks, 95), attendance: Math.max(base.attendance, 96), assignment: Math.max(base.assignment, 95), study_hours: Math.max(base.study_hours, 8.0) },
  ].forEach(pushCand);

  list.sort((a, b) => a.effort - b.effort);
  return list;
}

export function parseStudentsCsv(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { rows: [], errors: ["CSV is empty."] };

  const splitLine = (line) => {
    const out = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') inQ = !inQ;
      else if (ch === "," && !inQ) {
        out.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };

  const first = splitLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ""));
  const hasHeader = first.some((h) => ["name", "student", "marks", "attendance", "assignment"].includes(h));
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const colIndex = (aliases, fallback) => {
    if (!hasHeader) return fallback;
    const idx = first.findIndex((h) => aliases.includes(h));
    return idx >= 0 ? idx : fallback;
  };

  const iName = colIndex(["name", "student", "studentname", "fullname"], 0);
  const iRoll = colIndex(["roll_no", "rollno", "roll", "id"], 1);
  const iMarks = colIndex(["marks", "internalmarks", "score"], 2);
  const iAtt = colIndex(["attendance", "attend"], 3);
  const iAssn = colIndex(["assignment", "assignments", "assignmentscore"], 4);
  const iStudy = colIndex(["study_hours", "studyhours", "study", "hours"], 5);

  const rows = [];
  const errors = [];
  dataLines.forEach((line, idx) => {
    const cols = splitLine(line);
    const rowNum = idx + (hasHeader ? 2 : 1);
    const name = (cols[iName] || "").trim();
    const roll_no = (cols[iRoll] || "").trim();
    const marks = Number(cols[iMarks]);
    const attendance = Number(cols[iAtt]);
    const assignment = Number(cols[iAssn]);
    const study_hours = Number(cols[iStudy]);

    const probs = [];
    if (!name) probs.push("Missing name");
    if (Number.isNaN(marks) || marks < 0 || marks > 100) probs.push("Marks 0-100");
    if (Number.isNaN(attendance) || attendance < 0 || attendance > 100) probs.push("Attendance 0-100");
    if (Number.isNaN(assignment) || assignment < 0 || assignment > 100) probs.push("Assignments 0-100");
    if (Number.isNaN(study_hours) || study_hours < 0 || study_hours > 16) probs.push("Study hours 0-16");

    if (probs.length) {
      errors.push(`Row ${rowNum}: ${probs.join(", ")}`);
    } else {
      rows.push({ name, roll_no, marks, attendance, assignment, study_hours });
    }
  });

  return { rows, errors };
}

export function studentsToCsv(rows) {
  const header = ["Name", "Roll No", "Marks (%)", "Attendance (%)", "Assignments (%)", "Study Hours/Day", "Prediction", "Confidence (%)", "Support Level", "Intervention Status", "Top Action"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const body = rows.map((r) => [
    r.name,
    r.roll_no || "",
    r.marks,
    r.attendance,
    r.assignment,
    r.study_hours,
    r.prediction,
    Math.round((r.confidence || 0) * 100),
    r.support || "On Track",
    r.intervention_status || "Open",
    r.recommendations?.[0]?.title || "",
  ].map(esc).join(","));
  return [header.map(esc).join(","), ...body].join("\n");
}
