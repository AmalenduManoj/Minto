import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import {
  type AppRoute,
  BottomNavigation,
  TopNavigation,
} from "./components/Navigation";
import { StartupSplash } from "./components/StartupSplash";
import { getBootstrapData, isTauri, updateSetting } from "./lib/api";
import { Home } from "./pages/Home";
import type { BootstrapData } from "./types";

const Analytics = lazy(async () => {
  const mod = await import("./pages/Analytics");
  return { default: mod.Analytics };
});

const Settings = lazy(async () => {
  const mod = await import("./pages/Settings");
  return { default: mod.Settings };
});

export default function App() {
  const runningInTauri = isTauri();
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashComplete = useCallback(() => setShowSplash(false), []);
  const [route, setRoute] = useState<AppRoute>("home");
  const [data, setData] = useState<BootstrapData | null>(null);
  const [dark, setDark] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const refreshData = useCallback(async () => {
    if (!runningInTauri) return;
    try {
      setLoadError(null);
      const bootstrap = await getBootstrapData();
      setData(bootstrap);
      setDark(bootstrap.settings.theme === "dark");
    } catch (err) {
      setLoadError(String(err));
    }
  }, [runningInTauri]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  async function handleToggleTheme() {
    const nextDark = !dark;
    setDark(nextDark);
    if (runningInTauri) {
      try {
        await updateSetting("theme", nextDark ? "dark" : "light");
        await refreshData();
      } catch (err) {
        setLoadError(String(err));
      }
    }
  }

  return (
    <div
      className="min-h-full flex flex-col justify-between px-5 pb-4 max-w-md mx-auto"
      style={{
        paddingTop: "calc(env(safe-area-inset-top, 0px) + 1.75rem)",
        paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 1rem)",
      }}
    >
      {showSplash && <StartupSplash onComplete={handleSplashComplete} />}

      <TopNavigation
        route={route}
        dark={dark}
        onNavigate={setRoute}
        onToggleTheme={() => void handleToggleTheme()}
      />

      <main className="flex-1 overflow-y-auto">
        {!runningInTauri ? (
          <div className="py-8">
            <div
              className="p-5 rounded-2xl border space-y-3"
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
                Minto runs offline against a local SQLite database inside the
                Tauri native window. Run{" "}
                <code className="font-mono text-xs">cargo tauri dev</code>{" "}
                inside <code className="font-mono text-xs">nix develop</code> to
                open the native desktop app.
              </p>
            </div>
          </div>
        ) : loadError ? (
          <div className="py-8 text-xs text-red-600 dark:text-red-400 font-mono">
            {loadError}
          </div>
        ) : !data ? (
          <div
            className="py-12 text-center text-xs"
            style={{ color: "var(--ink-secondary)" }}
          >
            Opening ledger...
          </div>
        ) : route === "home" ? (
          <Home data={data} onDataChanged={refreshData} />
        ) : (
          <Suspense
            fallback={
              <div
                className="py-12 text-center text-xs"
                style={{ color: "var(--ink-secondary)" }}
              >
                Loading...
              </div>
            }
          >
            {route === "analytics" ? (
              <Analytics
                currency={data.settings.currency}
                categories={data.categories}
                recentExpenses={data.recentExpenses}
                onDataChanged={refreshData}
              />
            ) : (
              <Settings
                data={data}
                dark={dark}
                onToggleTheme={() => void handleToggleTheme()}
                onDataChanged={refreshData}
              />
            )}
          </Suspense>
        )}
      </main>

      <BottomNavigation route={route} onNavigate={setRoute} />
    </div>
  );
}
