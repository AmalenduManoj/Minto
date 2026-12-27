import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Database,
  Moon,
  Plus,
  Sun,
  Trash2,
} from "lucide-react";
import {
  addExpense,
  deleteExpense,
  formatMoney,
  getBootstrapData,
  isTauri,
  updateSetting,
} from "./lib/api";
import type { BootstrapData } from "./types";

export default function App() {
  const runningInTauri = isTauri();
  const [data, setData] = useState<BootstrapData | null>(null);
  const [dark, setDark] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  async function refresh() {
    if (!runningInTauri) return;
    try {
      setError(null);
      const bootstrap = await getBootstrapData();
      setData(bootstrap);
      setDark(bootstrap.settings.theme === "dark");
    } catch (err) {
      setError(String(err));
    }
  }

  useEffect(() => {
    void refresh();
  }, [runningInTauri]);

  async function handleToggleTheme() {
    const nextDark = !dark;
    setDark(nextDark);
    if (runningInTauri) {
      try {
        await updateSetting("theme", nextDark ? "dark" : "light");
      } catch (err) {
        setError(String(err));
      }
    }
  }

  async function handleAddSampleExpense() {
    if (!data || data.categories.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      await addExpense({
        amountMinor: 12000, // ₹ 120.00
        categoryId: data.categories[0].id,
        note: "Sample coffee & snack",
      });
      await refresh();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    setBusy(true);
    setError(null);
    try {
      await deleteExpense(id);
      await refresh();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  }

  const currency = data?.settings.currency ?? "INR";

  return (
    <div className="min-h-full flex flex-col justify-between p-5 max-w-md mx-auto">
      {/* Top Bar */}
      <header className="flex items-center justify-between py-2">
        <div className="flex items-center gap-2">
          <span
            className="inline-block w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: "var(--accent-mint)" }}
          />
          <span className="font-semibold tracking-tight text-lg">Minto</span>
        </div>

        <button
          type="button"
          onClick={handleToggleTheme}
          aria-label="Toggle color theme"
          className="p-2 rounded-lg border transition-colors cursor-pointer"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-rule)",
          }}
        >
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Main Content */}
      <main className="my-auto py-6 space-y-4">
        {!runningInTauri ? (
          <div
            className="p-5 rounded-xl border space-y-3"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-rule)",
            }}
          >
            <div className="flex items-center gap-2 font-semibold text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>Opened in a regular web browser</span>
            </div>
            <p
              className="text-sm leading-relaxed"
              style={{ color: "var(--ink-secondary)" }}
            >
              You are viewing Vite&apos;s preview URL in a browser tab, where
              Tauri&apos;s Rust &amp; SQLite bridge (
              <code className="font-mono text-xs">
                window.__TAURI_INTERNALS__
              </code>
              ) does not exist.
            </p>
            <div
              className="p-3 rounded-lg border font-mono text-xs space-y-1"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-rule)",
              }}
            >
              <div>cd ~/Projects/minto</div>
              <div>nix develop</div>
              <div>cargo tauri dev</div>
            </div>
            <p
              className="text-xs"
              style={{ color: "var(--ink-secondary)" }}
            >
              Wait for Cargo to finish compiling—a separate native{" "}
              <strong>Minto</strong> desktop window will open automatically.
            </p>
          </div>
        ) : (
          <div
            className="p-5 rounded-xl border space-y-4"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-rule)",
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p
                  className="text-xs font-medium flex items-center gap-1.5"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  <Database className="w-3.5 h-3.5" />
                  Phase 3 · SQLite Connected
                </p>
                <h1 className="text-2xl font-semibold tracking-tight tabular-nums mt-1">
                  {formatMoney(data?.todayTotalMinor ?? 0, currency)}
                </h1>
                <p
                  className="text-xs"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  Spent today · {data?.categories.length ?? 0} seeded categories
                  in <code className="font-mono">minto.db</code>
                </p>
              </div>
            </div>

            {/* Seeded Category Pills */}
            {data && (
              <div className="flex flex-wrap gap-1.5">
                {data.categories.map((cat) => (
                  <span
                    key={cat.id}
                    className="text-xs px-2.5 py-1 rounded-md border font-medium"
                    style={{
                      backgroundColor: "var(--bg-subtle)",
                      borderColor: "var(--border-rule)",
                    }}
                  >
                    {cat.name}
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={busy || !data}
              onClick={handleAddSampleExpense}
              className="w-full py-2.5 px-4 rounded-lg font-medium text-white transition-opacity hover:opacity-95 active:opacity-90 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              style={{ backgroundColor: "var(--accent-mint)" }}
            >
              <Plus className="w-4 h-4" />
              Add {formatMoney(12000, currency)} sample expense (Food)
            </button>

            {/* Recent SQLite Rows */}
            {data && data.recentExpenses.length > 0 && (
              <div className="space-y-2 pt-1">
                <p
                  className="text-xs font-medium"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  Saved rows in SQLite ({data.recentExpenses.length})
                </p>
                <ul className="space-y-1.5 max-h-44 overflow-y-auto">
                  {data.recentExpenses.map((exp) => (
                    <li
                      key={exp.id}
                      className="flex items-center justify-between text-sm px-3 py-2 rounded-lg border"
                      style={{
                        backgroundColor: "var(--bg-subtle)",
                        borderColor: "var(--border-rule)",
                      }}
                    >
                      <div>
                        <span className="font-medium">{exp.categoryName}</span>
                        {exp.note && (
                          <span
                            className="text-xs ml-2"
                            style={{ color: "var(--ink-secondary)" }}
                          >
                            {exp.note}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium tabular-nums">
                          {formatMoney(exp.amountMinor, currency)}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(exp.id)}
                          aria-label="Delete expense"
                          className="p-1 rounded hover:opacity-75 cursor-pointer"
                          style={{ color: "var(--ink-secondary)" }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {error && (
              <p className="text-xs text-red-600 dark:text-red-400 font-mono break-all">
                {error}
              </p>
            )}
          </div>
        )}
      </main>

      <footer
        className="text-center text-xs py-2"
        style={{ color: "var(--ink-secondary)" }}
      >
        Local-first SQLite · Bundled rusqlite + WAL mode
      </footer>
    </div>
  );
}
