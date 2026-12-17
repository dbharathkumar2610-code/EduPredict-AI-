import { useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Sparkles,
  Upload,
  Download,
  SlidersHorizontal,
  ArrowUpDown,
  FileSpreadsheet,
} from "lucide-react";
import { api, setSandboxMode } from "../api";
import { useFetch } from "../hooks";
import { SAMPLE_COHORT, TIER_ORDER, parseStudentsCsv, studentsToCsv } from "../mlFallback";
import {
  Badge,
  Modal,
  StudentForm,
  StudentDossierModal,
  Empty,
  Loading,
  ErrorBox,
  LABELS,
  StatusPill,
} from "../components/ui";

const SAMPLE_CSV_TEXT = [
  "name,roll_no,marks,attendance,assignment,study_hours",
  "Riya Nair,CS2025101,84,92,88,5.5",
  "Kiran Deshmukh,CS2025102,46,66,48,1.5",
  "Neha Kulkarni,CS2025103,64,79,68,3.0",
  "Devansh Malhotra,CS2025104,76,88,80,4.5",
].join("\n");

export default function Students({ toast, openSimulator }) {
  const fn = useCallback(() => api.students(), []);
  const { data, loading, error, reload } = useFetch(fn);

  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);

  const [csvText, setCsvText] = useState("");

  const parsedCsv = useMemo(() => (csvText.trim() ? parseStudentsCsv(csvText) : { rows: [], errors: [] }), [csvText]);

  const rows = useMemo(() => {
    const filtered = (data || []).filter(
      (s) =>
        (cat === "All" || s.prediction === cat) &&
        `${s.name} ${s.roll_no || ""}`.toLowerCase().includes(q.toLowerCase())
    );
    return [...filtered].sort((a, b) => {
      if (sortBy === "risk") return TIER_ORDER[a.prediction] - TIER_ORDER[b.prediction] || b.confidence - a.confidence;
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "marks") return b.marks - a.marks;
      if (sortBy === "attendance") return b.attendance - a.attendance;
      if (sortBy === "confidence") return b.confidence - a.confidence;
      return (b.id || 0) - (a.id || 0);
    });
  }, [data, q, cat, sortBy]);

  const save = async (f) => {
    setBusy(true);
    try {
      if (modal.student) {
        await api.update(modal.student.id, f);
        toast("Student record updated");
      } else {
        await api.add(f);
        toast("Student added to cohort");
      }
      setModal(null);
      reload();
    } catch (e) {
      toast(e.message, true);
    } finally {
      setBusy(false);
    }
  };

  const del = async (s) => {
    if (!window.confirm(`Delete ${s.name}? This cannot be undone.`)) return;
    try {
      await api.remove(s.id);
      toast("Student deleted");
      reload();
    } catch (e) {
      toast(e.message, true);
    }
  };

  const seed = async () => {
    try {
      await api.seed();
      toast("Added 16 sample students");
      reload();
    } catch (e) {
      toast(e.message, true);
    }
  };

  const handleCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ""));
    reader.readAsText(file);
  };

  const handleBatchImport = async () => {
    if (parsedCsv.rows.length === 0) return toast("Add valid CSV rows first.", true);
    setBusy(true);
    try {
      const res = await api.batchAdd(parsedCsv.rows);
      toast(`Imported ${res.added} students with live predictions`);
      setCsvText("");
      setModal(null);
      reload();
    } catch (e) {
      toast(e.message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = () => {
    if (!rows.length) return toast("No student records to export.", true);
    const csv = studentsToCsv(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `scholarpulse-cohort-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast(`Exported ${rows.length} student records`);
  };

  const handleDownloadTemplate = () => {
    const template = [
      "name,roll_no,marks,attendance,assignment,study_hours",
      ...SAMPLE_COHORT.slice(0, 5).map((s) => `${s.name},${s.roll_no},${s.marks},${s.attendance},${s.assignment},${s.study_hours}`),
    ].join("\n");
    const blob = new Blob([template], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "scholarpulse-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Cohort Directory
          </span>
          <h1 className="mt-0.5 text-3xl font-bold text-[var(--ink)]">Students</h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Live ML predictions, bulk CSV import/export, printable report cards, and What-If launch.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className="btn btn-ghost !text-xs" onClick={() => setModal({ type: "csv" })}>
            <Upload size={15} />
            Import CSV
          </button>
          <button className="btn btn-ghost !text-xs" onClick={handleExportCsv} disabled={!rows.length}>
            <Download size={15} />
            Export CSV
          </button>
          <button className="btn btn-primary !text-xs" onClick={() => setModal({ type: "form" })}>
            <Plus size={16} />
            Add Student
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search size={16} className="absolute left-3.5 top-3 text-[var(--ink-muted)]" />
            <input
              className="field !pl-9"
              placeholder="Search by student name or roll number…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>

          <select
            className="field !w-auto"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            aria-label="Filter by performance tier"
          >
            {["All", ...LABELS].map((l) => (
              <option key={l} value={l}>
                {l === "All" ? "All Tiers" : l}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
            <ArrowUpDown size={14} />
            <select
              className="bg-transparent font-medium text-[var(--ink)] outline-none"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort students"
            >
              <option value="newest">Sort: Newest</option>
              <option value="risk">Sort: Highest Risk</option>
              <option value="marks">Sort: Marks (High-Low)</option>
              <option value="attendance">Sort: Attendance (High-Low)</option>
              <option value="confidence">Sort: Confidence</option>
              <option value="name">Sort: Name A-Z</option>
            </select>
          </label>
        </div>
      </div>

      {loading && <Loading text="Loading student cohort…" />}
      {error && (
        <ErrorBox
          msg={error}
          retry={reload}
          onSandbox={() => {
            setSandboxMode(true);
            reload();
          }}
        />
      )}

      {data && data.length === 0 && (
        <Empty
          title="No student records yet"
          hint="Add a student, import a class CSV roster, or load 16 realistic sample students to explore."
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <button className="btn btn-primary" onClick={seed}>
                <Sparkles size={15} />
                Load 16 Sample Students
              </button>
              <button className="btn btn-ghost" onClick={() => setModal({ type: "csv" })}>
                <Upload size={15} />
                Import CSV
              </button>
            </div>
          }
        />
      )}

      {data && data.length > 0 && (
        rows.length === 0 ? (
          <Empty title="No matching students" hint="Adjust your search term or tier filter to see students." />
        ) : (
          <>
            {/* Desktop Table: cleanly proportioned so all columns & actions fit with zero overflow */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card hidden overflow-hidden lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  <tr>
                    <th className="px-4 py-3.5">Student</th>
                    <th className="px-3 py-3.5">Marks</th>
                    <th className="px-3 py-3.5">Attend.</th>
                    <th className="px-3 py-3.5">Assign.</th>
                    <th className="px-3 py-3.5">Study</th>
                    <th className="px-3 py-3.5">Tier</th>
                    <th className="px-3 py-3.5">Conf.</th>
                    <th className="px-3 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {rows.map((s) => (
                    <tr key={s.id} className="transition hover:bg-[var(--bg-subtle)]/60">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--ink)]">{s.name}</div>
                        <div className="font-mono text-xs text-[var(--ink-muted)]">{s.roll_no || "—"}</div>
                      </td>
                      <td className="px-3 py-3 font-mono tabular-nums">{Number(s.marks).toFixed(1)}%</td>
                      <td className="px-3 py-3 font-mono tabular-nums">{Number(s.attendance).toFixed(1)}%</td>
                      <td className="px-3 py-3 font-mono tabular-nums">{Number(s.assignment).toFixed(1)}%</td>
                      <td className="px-3 py-3 font-mono tabular-nums">{Number(s.study_hours).toFixed(1)}h</td>
                      <td className="px-3 py-3">
                        <Badge label={s.prediction} />
                      </td>
                      <td className="px-3 py-3 font-mono tabular-nums">{Math.round(s.confidence * 100)}%</td>
                      <td className="px-3 py-3">
                        <StatusPill status={s.intervention_status || "Open"} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            className="rounded-lg p-1.5 text-[var(--ink-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--ink)]"
                            title="Open Dossier & Report Card"
                            aria-label={`View ${s.name}`}
                            onClick={() => setModal({ type: "view", student: s })}
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            className="rounded-lg p-1.5 text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
                            title="Run What-If Simulation"
                            aria-label={`Simulate ${s.name}`}
                            onClick={() => openSimulator(s)}
                          >
                            <SlidersHorizontal size={16} />
                          </button>
                          <button
                            className="rounded-lg p-1.5 text-[var(--ink-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--ink)]"
                            title="Edit Student"
                            aria-label={`Edit ${s.name}`}
                            onClick={() => setModal({ type: "form", student: s })}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            className="rounded-lg p-1.5 text-rose-500 transition hover:bg-rose-500/10"
                            title="Delete Student"
                            aria-label={`Delete ${s.name}`}
                            onClick={() => del(s)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>

            {/* Tablet & Mobile Card Grid */}
            <div className="grid gap-3 md:grid-cols-2 lg:hidden">
              {rows.map((s) => (
                <div key={s.id} className="card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[var(--ink)]">{s.name}</div>
                      <div className="font-mono text-xs text-[var(--ink-muted)]">{s.roll_no || "No roll number"}</div>
                    </div>
                    <Badge label={s.prediction} />
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                    {[
                      ["Marks", `${Number(s.marks).toFixed(0)}%`],
                      ["Attend", `${Number(s.attendance).toFixed(0)}%`],
                      ["Assign", `${Number(s.assignment).toFixed(0)}%`],
                      ["Study", `${Number(s.study_hours).toFixed(1)}h`],
                    ].map(([l, v]) => (
                      <div key={l} className="rounded-lg bg-[var(--bg-subtle)] py-1.5">
                        <div className="font-mono text-xs font-semibold text-[var(--ink)]">{v}</div>
                        <div className="text-[10px] text-[var(--ink-muted)]">{l}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[var(--ink-secondary)]">
                        {Math.round(s.confidence * 100)}% conf.
                      </span>
                      <StatusPill status={s.intervention_status || "Open"} />
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                        aria-label={`View ${s.name}`}
                        onClick={() => setModal({ type: "view", student: s })}
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        className="rounded-lg p-1.5 text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                        aria-label={`Simulate ${s.name}`}
                        onClick={() => openSimulator(s)}
                      >
                        <SlidersHorizontal size={16} />
                      </button>
                      <button
                        className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                        aria-label={`Edit ${s.name}`}
                        onClick={() => setModal({ type: "form", student: s })}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                        aria-label={`Delete ${s.name}`}
                        onClick={() => del(s)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modal?.type === "form"}
        onClose={() => setModal(null)}
        title={modal?.student ? `Edit ${modal.student.name}` : "Add Student to Cohort"}
      >
        {modal?.type === "form" && (
          <StudentForm
            key={modal.student?.id || "new"}
            initial={modal.student}
            busy={busy}
            submitLabel={modal.student ? "Save Changes" : "Add Student"}
            onSubmit={save}
          />
        )}
      </Modal>

      {/* Dossier / Report Card Modal */}
      <StudentDossierModal
        student={modal?.type === "view" ? modal.student : null}
        open={modal?.type === "view"}
        onClose={() => setModal(null)}
        onSimulate={openSimulator}
        onUpdated={reload}
        toast={toast}
      />

      {/* Bulk CSV Import Modal */}
      <Modal open={modal?.type === "csv"} onClose={() => setModal(null)} title="Bulk CSV Cohort Import" maxWidth="max-w-3xl">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-subtle)] p-3.5 text-xs text-[var(--ink-secondary)]">
            <span>
              Columns: <code className="font-mono font-semibold text-[var(--ink)]">name, roll_no, marks, attendance, assignment, study_hours</code>
            </span>
            <div className="flex gap-2">
              <button className="btn btn-ghost !py-1 !text-xs" onClick={handleDownloadTemplate}>
                <Download size={13} />
                Template CSV
              </button>
              <button className="btn btn-soft !py-1 !text-xs" onClick={() => setCsvText(SAMPLE_CSV_TEXT)}>
                <FileSpreadsheet size={13} />
                Paste Sample Rows
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="btn btn-ghost cursor-pointer !text-xs">
              <Upload size={14} />
              Choose .csv File
              <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleCsvFile} />
            </label>
            <span className="text-xs text-[var(--ink-muted)]">or paste comma-separated rows below:</span>
          </div>

          <textarea
            rows={6}
            className="field font-mono text-xs"
            placeholder={SAMPLE_CSV_TEXT}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
          />

          {parsedCsv.errors.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
              <div className="font-semibold">Skipped {parsedCsv.errors.length} invalid row(s):</div>
              <ul className="mt-1 list-disc pl-4">
                {parsedCsv.errors.slice(0, 4).map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {parsedCsv.rows.length > 0 && (
            <div className="rounded-xl border border-[var(--border)] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-subtle)] text-[var(--ink-muted)]">
                  <tr>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Roll</th>
                    <th className="px-3 py-2">Marks</th>
                    <th className="px-3 py-2">Attend.</th>
                    <th className="px-3 py-2">Assign.</th>
                    <th className="px-3 py-2">Study</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {parsedCsv.rows.slice(0, 6).map((r, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-1.5 font-medium">{r.name}</td>
                      <td className="px-3 py-1.5 font-mono">{r.roll_no || "—"}</td>
                      <td className="px-3 py-1.5 font-mono">{r.marks}%</td>
                      <td className="px-3 py-1.5 font-mono">{r.attendance}%</td>
                      <td className="px-3 py-1.5 font-mono">{r.assignment}%</td>
                      <td className="px-3 py-1.5 font-mono">{r.study_hours}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsedCsv.rows.length > 6 && (
                <div className="border-t border-[var(--border)] px-3 py-1.5 text-[11px] text-[var(--ink-muted)]">
                  + {parsedCsv.rows.length - 6} more ready to import
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={() => setModal(null)}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              disabled={busy || parsedCsv.rows.length === 0}
              onClick={handleBatchImport}
            >
              <Upload size={15} />
              {busy ? "Importing…" : `Import ${parsedCsv.rows.length} Student${parsedCsv.rows.length === 1 ? "" : "s"}`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
