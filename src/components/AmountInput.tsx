import { useEffect, useRef } from "react";
import { getCurrencySymbol } from "../lib/api";

interface AmountInputProps {
  value: string;
  note: string;
  currency: string;
  onChange: (next: string) => void;
  onNoteChange: (next: string) => void;
  onSubmit: () => void;
}

export function AmountInput({
  value,
  note,
  currency,
  onChange,
  onNoteChange,
  onSubmit,
}: AmountInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const symbol = getCurrencySymbol(currency);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function handleChange(raw: string) {
    const cleaned = raw.replace(/[^0-9.]/g, "");
    if (cleaned === "") {
      onChange("");
      return;
    }
    if (/^\d{0,9}(\.\d{0,2})?$/.test(cleaned)) {
      const normalized =
        cleaned.length > 1 &&
        cleaned.startsWith("0") &&
        !cleaned.startsWith("0.")
          ? cleaned.replace(/^0+/, "") || "0"
          : cleaned;
      onChange(normalized);
    }
  }

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="rounded-2xl border px-5 pt-6 pb-4 text-center transition-colors cursor-text"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-rule)",
      }}
    >
      <label
        htmlFor="minto-amount-input"
        className="block text-sm font-medium mb-2"
        style={{ color: "var(--ink-secondary)" }}
      >
        Add expense
      </label>

      <div className="flex items-baseline justify-center gap-1.5">
        <span
          className="text-3xl sm:text-4xl font-medium select-none"
          style={{ color: "var(--ink-secondary)" }}
        >
          {symbol}
        </span>
        <input
          ref={inputRef}
          id="minto-amount-input"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSubmit();
            }
          }}
          style={{
            width: `${Math.max((value || "0.00").length + 0.6, 4.2)}ch`,
            maxWidth: "11ch",
            color: "var(--ink-primary)",
          }}
          className="bg-transparent text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums text-left focus:outline-none placeholder:opacity-35"
        />
      </div>

      <p
        className="text-xs mt-1.5"
        style={{ color: "var(--ink-secondary)" }}
      >
        Enter amount
      </p>

      {/* Inline optional note directly below "Enter amount" */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mt-3.5 pt-3 border-t"
        style={{ borderColor: "var(--border-rule)" }}
      >
        <input
          type="text"
          maxLength={80}
          aria-label="Optional note"
          placeholder="Add a note (optional)"
          value={note}
          onChange={(e) => onNoteChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSubmit();
            }
          }}
          style={{ color: "var(--ink-primary)" }}
          className="w-full bg-transparent text-center text-xs focus:outline-none placeholder:opacity-55 cursor-text"
        />
      </div>
    </div>
  );
}
