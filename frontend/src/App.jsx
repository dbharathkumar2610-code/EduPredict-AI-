import { useState, useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutGrid,
  Users,
  SlidersHorizontal,
  LifeBuoy,
  Cpu,
  Menu,
  X,
  Sun,
  Moon,
  Radio,
  Sparkles,
} from "lucide-react";
import Dashboard from "./pages/Dashboard.jsx";
import Students from "./pages/Students.jsx";
import Simulator from "./pages/Simulator.jsx";
import Support from "./pages/Support.jsx";
import Model from "./pages/Model.jsx";
import { isSandboxMode, setSandboxMode, subscribeEngineMode } from "./api";

const ROUTES = [
  { key: "dashboard", path: "/", label: "Overview", icon: LayoutGrid },
  { key: "students", path: "/students", label: "Cohort", icon: Users },
  { key: "simulator", path: "/simulator", label: "What-If Lab", icon: SlidersHorizontal },
  { key: "support", path: "/support", label: "Support", icon: LifeBuoy },
  { key: "model", path: "/model", label: "Model Lab", icon: Cpu },
];

const BASE_PATH = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");

function stripBase(pathname) {
  let p = pathname;
  if (BASE_PATH && p.toLowerCase().startsWith(BASE_PATH.toLowerCase())) {
    p = p.slice(BASE_PATH.length) || "/";
  }
  return p.toLowerCase().replace(/\/+$/, "") || "/";
}

function withBase(routePath) {
  return routePath === "/" ? `${BASE_PATH}/` : `${BASE_PATH}${routePath}`;
}

function pageFromLocation() {
  const path = stripBase(window.location.pathname);
  if (path === "/predict" || path === "/simulator") return "simulator";
  const match = ROUTES.find((r) => r.path === path);
  return match ? match.key : "dashboard";
}

function ScholarPulseMark() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="var(--accent)" />
      <path
        d="M8 19.5H12.5L15.2 12L19.2 24L22.5 16L24.5 19.5H28"
        stroke="white"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="27.5" cy="10.5" r="2.2" fill="#FBBF24" />
    </svg>
  );
}

export default function App() {
  const [page, setPage] = useState(pageFromLocation);
  const [simTarget, setSimTarget] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [engineMode, setEngineMode] = useState(() => (isSandboxMode() ? "sandbox" : "live"));
  const [theme, setTheme] = useState(() => {
    try {
      return document.documentElement.getAttribute("data-theme") || "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => subscribeEngineMode(setEngineMode), []);

  useEffect(() => {
    const onPop = () => setPage(pageFromLocation());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("scholarpulse_theme", next);
    } catch {}
  };

  const toast = useCallback((msg, bad = false) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, bad }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const go = useCallback((key, opts = {}) => {
    const route = ROUTES.find((r) => r.key === key) || ROUTES[0];
    if (opts.student) setSimTarget(opts.student);
    setPage(route.key);
    setMenuOpen(false);
    const targetUrl = withBase(route.path);
    if (window.location.pathname !== targetUrl) {
      window.history.pushState({}, "", targetUrl);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openSimulator = useCallback(
    (student = null) => {
      setSimTarget(student);
      go("simulator");
    },
    [go]
  );

  const toggleSandbox = () => {
    const next = engineMode !== "sandbox";
    setSandboxMode(next);
    toast(next ? "Switched to Instant Local Sandbox" : "Connected to Live Render ML API");
  };

  const Page = {
    dashboard: Dashboard,
    students: Students,
    simulator: Simulator,
    support: Support,
    model: Model,
  }[page];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg-header)] backdrop-blur-md no-print">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <button onClick={() => go("dashboard")} className="flex items-center gap-3 text-left">
            <ScholarPulseMark />
            <div>
              <div className="font-display text-base font-bold leading-tight text-[var(--ink)]">
                ScholarPulse <span className="text-[var(--accent)]">AI</span>
              </div>
              <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                Early-Warning &amp; What-If Studio
              </div>
            </div>
          </button>

          <nav className="hidden items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-1 lg:flex">
            {ROUTES.map(({ key, label, icon: Icon }) => {
              const active = page === key;
              return (
                <button
                  key={key}
                  onClick={() => go(key)}
                  className={`relative flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-sm font-medium transition ${
                    active ? "text-[var(--accent-ink)]" : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-xl bg-[var(--accent)]"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                  <Icon size={15} className="relative" />
                  <span className="relative">{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleSandbox}
              title="Toggle between Live Render ML API and Instant Local Sandbox"
              className="hidden items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition hover:border-[var(--accent)] sm:inline-flex"
            >
              {engineMode === "sandbox" ? (
                <>
                  <Sparkles size={13} className="text-amber-500" />
                  <span>Sandbox</span>
                </>
              ) : (
                <>
                  <Radio size={13} className="text-emerald-500" />
                  <span>Live ML</span>
                </>
              )}
            </button>

            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] transition hover:text-[var(--ink)]"
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            >
              {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            </button>

            <button
              onClick={() => openSimulator(null)}
              className="hidden btn btn-primary !py-2 !text-xs sm:inline-flex"
            >
              <SlidersHorizontal size={14} />
              What-If Lab
            </button>

            <button
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink)] lg:hidden"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="border-t border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3 lg:hidden"
            >
              <div className="grid gap-1">
                {ROUTES.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    onClick={() => go(key)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium ${
                      page === key
                        ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
                <button
                  onClick={toggleSandbox}
                  className="mt-1 flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)]"
                >
                  <span>ML Engine Mode</span>
                  <span className="font-mono font-semibold text-[var(--ink)]">
                    {engineMode === "sandbox" ? "Instant Sandbox" : "Live Render API"}
                  </span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${page}-${engineMode}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <Page go={go} toast={toast} openSimulator={openSimulator} simTarget={simTarget} setSimTarget={setSimTarget} />
          </motion.div>
        </AnimatePresence>
      </main>

      <div className="fixed bottom-4 right-4 z-[60] space-y-2 no-print" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 36 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 36 }}
              className={`card px-4 py-3 text-sm font-medium ${
                t.bad ? "border-rose-500/40 text-rose-600 dark:text-rose-300" : "border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {t.msg}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
