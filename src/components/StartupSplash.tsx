import { useEffect, useState } from "react";

interface StartupSplashProps {
  onComplete: () => void;
}

export function StartupSplash({ onComplete }: StartupSplashProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const holdMs = prefersReduced ? 180 : 760;
    const fadeMs = prefersReduced ? 120 : 240;

    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, holdMs);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, holdMs + fadeMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3.5 transition-opacity duration-200"
      style={{
        backgroundColor: "var(--bg-canvas)",
        opacity: fadingOut ? 0 : 1,
        pointerEvents: fadingOut ? "none" : "auto",
      }}
    >
      <div className="minto-splash-badge flex flex-col items-center gap-3">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1024 1024"
          className="w-20 h-20 drop-shadow-sm"
        >
          <rect width="1024" height="1024" rx="224" fill="#0F7B55" />
          <path
            className="minto-splash-stroke"
            d="M276 704V336c0-22 26-34 42-18l194 198 194-198c16-16 42-4 42 18v368"
            fill="none"
            stroke="#F6F8F6"
            strokeWidth="88"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            className="minto-splash-dot"
            cx="512"
            cy="704"
            r="46"
            fill="#DDF3EA"
          />
        </svg>

        <span
          className="text-lg font-semibold tracking-tight"
          style={{ color: "var(--ink-primary)" }}
        >
          Minto
        </span>
      </div>
    </div>
  );
}
