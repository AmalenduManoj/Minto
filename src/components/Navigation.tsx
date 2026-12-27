import {
  ArrowLeft,
  BarChart3,
  Coffee,
  Moon,
  PlusCircle,
  Settings,
  Sun,
} from "lucide-react";
import { SUPPORT_URL } from "../config";
import { openExternalLink } from "../lib/api";

export type AppRoute = "home" | "analytics" | "settings";

interface TopNavigationProps {
  route: AppRoute;
  dark: boolean;
  onNavigate: (next: AppRoute) => void;
  onToggleTheme: () => void;
}

export function TopNavigation({
  route,
  dark,
  onNavigate,
  onToggleTheme,
}: TopNavigationProps) {
  const isSettings = route === "settings";

  return (
    <header className="flex items-center justify-between py-2.5 shrink-0">
      {/* Top Left: Settings (or Back to Home when inside Settings / Analytics) */}
      {route === "home" ? (
        <button
          type="button"
          onClick={() => onNavigate("settings")}
          aria-label="Open settings"
          className="p-2.5 rounded-xl border transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-rule)",
          }}
        >
          <Settings className="w-4 h-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onNavigate("home")}
          aria-label="Back to expense entry"
          className="py-2 px-3 rounded-xl border transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-rule)",
          }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>
      )}

      {/* Center Brand / Screen Title */}
      <button
        type="button"
        onClick={() => onNavigate("home")}
        className="flex items-center gap-2 cursor-pointer"
      >
        <span
          className="inline-block w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: "var(--accent-mint)" }}
        />
        <span className="font-semibold tracking-tight text-base">
          {route === "home"
            ? "Minto"
            : isSettings
              ? "Settings"
              : "Analytics"}
        </span>
      </button>

      {/* Top Right: Dark / Light mode toggle */}
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
        className="p-2.5 rounded-xl border transition-colors cursor-pointer"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-rule)",
        }}
      >
        {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
    </header>
  );
}

interface BottomNavigationProps {
  route: AppRoute;
  onNavigate: (next: AppRoute) => void;
}

export function BottomNavigation({ route, onNavigate }: BottomNavigationProps) {
  const isAnalytics = route === "analytics";

  return (
    <nav
      aria-label="Bottom navigation"
      className="pt-3 pb-1 shrink-0 grid grid-cols-2 gap-2.5"
    >
      {/* Bottom Left: Buy me a coffee */}
      <button
        type="button"
        onClick={() => void openExternalLink(SUPPORT_URL)}
        className="py-2.5 px-3.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-rule)",
          color: "var(--ink-secondary)",
        }}
      >
        <Coffee className="w-4 h-4 shrink-0" />
        <span>Buy me a coffee</span>
      </button>

      {/* Bottom Right: Graph / Analytics (or Add expense when already on Analytics) */}
      {isAnalytics ? (
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="py-2.5 px-3.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
          style={{
            backgroundColor: "var(--accent-mint-soft)",
            borderColor: "var(--accent-mint)",
            color: "var(--ink-primary)",
          }}
        >
          <PlusCircle
            className="w-4 h-4 shrink-0"
            style={{ color: "var(--accent-mint)" }}
          />
          <span>Add expense</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onNavigate("analytics")}
          className="py-2.5 px-3.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-rule)",
            color: "var(--ink-primary)",
          }}
        >
          <BarChart3
            className="w-4 h-4 shrink-0"
            style={{ color: "var(--accent-mint)" }}
          />
          <span>Analytics</span>
        </button>
      )}
    </nav>
  );
}
