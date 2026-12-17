import {
  FEATURES,
  LABELS,
  SAMPLE_COHORT,
  SAMPLE_MODEL_INFO,
  TIER_ORDER,
  buildCandidateSteps,
  localPredict,
} from "./mlFallback";

const DEFAULT_API = import.meta.env.VITE_API_URL || "https://edupredict-ai-lcvp.onrender.com";
const SANDBOX_KEY = "scholarpulse_sandbox_mode";
const SANDBOX_DB_KEY = "scholarpulse_sandbox_students_v1";
const NOTES_KEY = "scholarpulse_notes_v1";
const STATUS_KEY = "scholarpulse_status_v1";

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

let sandboxMode = (() => {
  try {
    return localStorage.getItem(SANDBOX_KEY) === "1";
  } catch {
    return false;
  }
})();

const listeners = new Set();
export function subscribeEngineMode(fn) {
  listeners.add(fn);
  fn(sandboxMode ? "sandbox" : "live");
  return () => listeners.delete(fn);
}

export function setSandboxMode(enabled) {
  sandboxMode = Boolean(enabled);
  try {
    localStorage.setItem(SANDBOX_KEY, sandboxMode ? "1" : "0");
  } catch {}
  listeners.forEach((fn) => fn(sandboxMode ? "sandbox" : "live"));
}

export function isSandboxMode() {
  return sandboxMode;
}

function mergeLocalMeta(student) {
  const statusMap = readJson(STATUS_KEY, {});
  const notesMap = readJson(NOTES_KEY, {});
  const idStr = String(student.id);
  const notes = notesMap[idStr] || [];
  return {
    ...student,
    intervention_status: student.intervention_status || statusMap[idStr] || "Open",
    notes_count: typeof student.notes_count === "number" ? student.notes_count : notes.length,
  };
}

function getSandboxRows() {
  const stored = readJson(SANDBOX_DB_KEY, null);
  const raw = Array.isArray(stored) ? stored : [];
  return raw.map((r) => mergeLocalMeta({ ...r, ...localPredict(r) }));
}

function saveSandboxRows(rows) {
  const cleanRows = rows.map(({ id, name, roll_no, marks, attendance, assignment, study_hours, intervention_status, created_at }) => ({
    id,
    name,
    roll_no,
    marks,
    attendance,
    assignment,
    study_hours,
    intervention_status: intervention_status || "Open",
    created_at: created_at || new Date().toISOString(),
  }));
  writeJson(SANDBOX_DB_KEY, cleanRows);
}

function buildStatsFromRows(rows) {
  const dist = { "At Risk": 0, Average: 0, Good: 0, Excellent: 0 };
  rows.forEach((r) => {
    dist[r.prediction] = (dist[r.prediction] || 0) + 1;
  });
  const total = rows.length;
  const avg = (arr, k) => (arr.length ? Number((arr.reduce((sum, r) => sum + Number(r[k]), 0) / arr.length).toFixed(1)) : 0);
  const averages = Object.fromEntries(FEATURES.map((k) => [k, avg(rows, k)]));
  const by_category = LABELS.map((category) => {
    const group = rows.filter((r) => r.prediction === category);
    return {
      category,
      ...Object.fromEntries(FEATURES.map((k) => [k, avg(group, k)])),
    };
  });
  const flagged = rows.filter((r) => r.support);
  return {
    total,
    distribution: dist,
    at_risk: dist["At Risk"],
    needs_support: flagged.length,
    resolved_support: flagged.filter((r) => r.intervention_status === "Resolved").length,
    bottlenecks: {
      low_attendance: flagged.filter((r) => r.attendance < 75).length,
      low_marks: flagged.filter((r) => r.marks < 50).length,
      low_assignments: flagged.filter((r) => r.assignment < 50).length,
      low_study_hours: flagged.filter((r) => r.study_hours < 2).length,
    },
    averages,
    by_category,
    scatter: rows.map((r) => ({
      name: r.name,
      marks: r.marks,
      study_hours: r.study_hours,
      attendance: r.attendance,
      category: r.prediction,
    })),
    recent: rows.slice(0, 5),
  };
}

let v2SupportPromise = null;
async function supportsV2() {
  if (sandboxMode) return false;
  if (!v2SupportPromise) {
    v2SupportPromise = fetch(`${DEFAULT_API}/api/health`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => Boolean(d && d.service === "ScholarPulse AI"))
      .catch(() => false);
  }
  return v2SupportPromise;
}

async function req(path, opts = {}) {
  let res;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), opts.timeoutMs || 45000);
  const headers = opts.body ? { "Content-Type": "application/json", ...(opts.headers || {}) } : opts.headers;
  try {
    res = await fetch(`${DEFAULT_API}/api${path}`, {
      ...opts,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      throw new Error("The ML server took too long to respond (Render may be waking from sleep).");
    }
    throw new Error("Cannot reach the live ML server.");
  }
  clearTimeout(timeoutId);

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

const body = (b) => JSON.stringify(b);

async function remoteGoalSeek(base, targetTier, predictFn, exhaustive = false) {
  const baseRes = await predictFn(base);
  const targetIdx = TIER_ORDER[targetTier] ?? 2;
  if (TIER_ORDER[baseRes.prediction] >= targetIdx) {
    return {
      achievable: true,
      already_met: true,
      target_tier: targetTier,
      metrics: { ...base },
      result: baseRes,
      effort_score: 0,
    };
  }
  const allCandidates = buildCandidateSteps(base);
  if (exhaustive) {
    for (const c of allCandidates) {
      const result = await predictFn(c.metrics);
      if (TIER_ORDER[result.prediction] >= targetIdx) {
        return {
          achievable: true,
          already_met: false,
          target_tier: targetTier,
          metrics: c.metrics,
          effort_score: c.effort,
          result,
        };
      }
    }
    return { achievable: false, target_tier: targetTier };
  }

  // Sample across effort spectrum plus top-tier anchors, evaluated in small batches with early stop
  const shortlist = [];
  const maxSamples = 14;
  const step = Math.max(1, Math.floor((allCandidates.length - 3) / maxSamples));
  for (let i = 0; i < allCandidates.length - 3 && shortlist.length < maxSamples; i += step) {
    shortlist.push(allCandidates[i]);
  }
  shortlist.push(...allCandidates.slice(-3));

  let hit = null;
  const batchSize = 4;
  for (let i = 0; i < shortlist.length; i += batchSize) {
    const chunk = shortlist.slice(i, i + batchSize);
    const evaluated = await Promise.all(
      chunk.map(async (c) => {
        try {
          return { ...c, result: await predictFn(c.metrics) };
        } catch {
          return null;
        }
      })
    );
    hit = evaluated.find((c) => c && TIER_ORDER[c.result.prediction] >= targetIdx);
    if (hit) break;
  }

  if (!hit) {
    return { achievable: false, target_tier: targetTier };
  }
  return {
    achievable: true,
    already_met: false,
    target_tier: targetTier,
    metrics: hit.metrics,
    effort_score: hit.effort,
    result: hit.result,
  };
}

export const api = {
  async students() {
    if (sandboxMode) return getSandboxRows();
    const rows = await req("/students");
    return rows.map(mergeLocalMeta);
  },

  async add(payload) {
    if (sandboxMode) {
      const rows = getSandboxRows();
      const nextId = rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;
      const clean = {
        id: nextId,
        name: payload.name.trim(),
        roll_no: (payload.roll_no || "").trim(),
        marks: Number(payload.marks),
        attendance: Number(payload.attendance),
        assignment: Number(payload.assignment),
        study_hours: Number(payload.study_hours),
        intervention_status: payload.intervention_status || "Open",
        created_at: new Date().toISOString(),
      };
      saveSandboxRows([clean, ...rows]);
      return mergeLocalMeta({ ...clean, ...localPredict(clean) });
    }
    const created = await req("/students", { method: "POST", body: body(payload) });
    return mergeLocalMeta(created);
  },

  async batchAdd(studentsList) {
    if (sandboxMode) {
      const existing = getSandboxRows();
      let nextId = existing.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0);
      const created = studentsList.map((s) => {
        nextId += 1;
        return {
          id: nextId,
          name: s.name.trim(),
          roll_no: (s.roll_no || "").trim(),
          marks: Number(s.marks),
          attendance: Number(s.attendance),
          assignment: Number(s.assignment),
          study_hours: Number(s.study_hours),
          intervention_status: "Open",
          created_at: new Date().toISOString(),
        };
      });
      saveSandboxRows([...created.slice().reverse(), ...existing]);
      return { added: created.length, students: created.map((r) => mergeLocalMeta({ ...r, ...localPredict(r) })) };
    }
    if (await supportsV2()) {
      return req("/students/batch", { method: "POST", body: body({ students: studentsList }) });
    }
    const added = [];
    for (const item of studentsList) {
      added.push(await req("/students", { method: "POST", body: body(item) }));
    }
    return { added: added.length, students: added.map(mergeLocalMeta) };
  },

  async update(id, payload) {
    if (sandboxMode) {
      const rows = getSandboxRows();
      const updated = rows.map((r) =>
        r.id === id
          ? {
              ...r,
              name: payload.name.trim(),
              roll_no: (payload.roll_no || "").trim(),
              marks: Number(payload.marks),
              attendance: Number(payload.attendance),
              assignment: Number(payload.assignment),
              study_hours: Number(payload.study_hours),
              intervention_status: payload.intervention_status || r.intervention_status || "Open",
            }
          : r
      );
      saveSandboxRows(updated);
      const item = updated.find((r) => r.id === id);
      return mergeLocalMeta({ ...item, ...localPredict(item) });
    }
    const res = await req(`/students/${id}`, { method: "PUT", body: body(payload) });
    return mergeLocalMeta(res);
  },

  async remove(id) {
    if (sandboxMode) {
      saveSandboxRows(getSandboxRows().filter((r) => r.id !== id));
      return { ok: true };
    }
    return req(`/students/${id}`, { method: "DELETE" });
  },

  async predict(payload) {
    if (sandboxMode) return localPredict(payload);
    return req("/predict", { method: "POST", body: body(payload) });
  },

  async simulate({ baseline, simulated, target_tier }) {
    if (sandboxMode) {
      const baseRes = localPredict(baseline);
      const simRes = localPredict(simulated);
      const desired = target_tier || LABELS[Math.min(LABELS.length - 1, TIER_ORDER[baseRes.prediction] + 1)];
      const target_plan = await remoteGoalSeek(baseline, desired, async (x) => localPredict(x), true);
      return {
        baseline: baseRes,
        simulated: simRes,
        deltas: Object.fromEntries(FEATURES.map((k) => [k, Number((simulated[k] - baseline[k]).toFixed(1))])),
        tier_shift: TIER_ORDER[simRes.prediction] - TIER_ORDER[baseRes.prediction],
        target_plan,
      };
    }

    if (await supportsV2()) {
      return req("/simulate", { method: "POST", body: body({ baseline, simulated, target_tier }) });
    }

    const [baseRes, simRes] = await Promise.all([
      req("/predict", { method: "POST", body: body(baseline) }),
      req("/predict", { method: "POST", body: body(simulated) }),
    ]);
    const desired = target_tier || LABELS[Math.min(LABELS.length - 1, TIER_ORDER[baseRes.prediction] + 1)];
    const target_plan = await remoteGoalSeek(baseline, desired, (x) =>
      req("/predict", { method: "POST", body: body(x) })
    );
    return {
      baseline: baseRes,
      simulated: simRes,
      deltas: Object.fromEntries(FEATURES.map((k) => [k, Number((simulated[k] - baseline[k]).toFixed(1))])),
      tier_shift: TIER_ORDER[simRes.prediction] - TIER_ORDER[baseRes.prediction],
      target_plan,
    };
  },

  async stats() {
    if (sandboxMode) return buildStatsFromRows(getSandboxRows());
    const data = await req("/stats");
    const enrichedRecent = (data.recent || []).map(mergeLocalMeta);
    // Compute bottlenecks client-side if older backend didn't provide them
    if (!data.bottlenecks) {
      const all = await api.students();
      return buildStatsFromRows(all);
    }
    return { ...data, recent: enrichedRecent };
  },

  async model() {
    if (sandboxMode) return SAMPLE_MODEL_INFO;
    const m = await req("/model-info");
    return {
      ...m,
      benchmarks: m.benchmarks || SAMPLE_MODEL_INFO.benchmarks,
    };
  },

  async seed() {
    if (sandboxMode) {
      const existing = getSandboxRows();
      let nextId = existing.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0);
      const seeded = SAMPLE_COHORT.map((s) => {
        nextId += 1;
        return { ...s, id: nextId, intervention_status: "Open", created_at: new Date().toISOString() };
      });
      saveSandboxRows([...seeded.slice().reverse(), ...existing]);
      return { ok: true, added: seeded.length };
    }
    return req("/seed", { method: "POST" });
  },

  async getNotes(studentId) {
    if (await supportsV2()) {
      return req(`/students/${studentId}/notes`);
    }
    const map = readJson(NOTES_KEY, {});
    return map[String(studentId)] || [];
  },

  async addNote(studentId, { author = "Advisor", note, status }) {
    if (await supportsV2()) {
      return req(`/students/${studentId}/notes`, {
        method: "POST",
        body: body({ author, note, status }),
      });
    }
    const map = readJson(NOTES_KEY, {});
    const idStr = String(studentId);
    const created = {
      id: Date.now(),
      student_id: studentId,
      author,
      note,
      created_at: new Date().toISOString(),
    };
    map[idStr] = [created, ...(map[idStr] || [])];
    writeJson(NOTES_KEY, map);
    if (status) {
      await api.updateStatus(studentId, status);
    }
    return created;
  },

  async updateStatus(studentId, status) {
    if (sandboxMode) {
      const rows = getSandboxRows().map((r) => (r.id === studentId ? { ...r, intervention_status: status } : r));
      saveSandboxRows(rows);
    } else if (await supportsV2()) {
      return req(`/students/${studentId}/status`, { method: "PATCH", body: body({ status }) });
    }
    const statusMap = readJson(STATUS_KEY, {});
    statusMap[String(studentId)] = status;
    writeJson(STATUS_KEY, statusMap);
    return { id: studentId, intervention_status: status };
  },
};
