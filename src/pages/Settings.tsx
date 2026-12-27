import { useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import {
  CATEGORY_ICON_OPTIONS,
  CategoryIcon,
} from "../components/CategoryIcon";
import {
  CURRENCIES,
  clearAllData,
  createCategory,
  deleteCategory,
  exportData,
  importData,
  todayIsoDate,
  updateSetting,
} from "../lib/api";
import type { BootstrapData } from "../types";

interface SettingsProps {
  data: BootstrapData;
  dark: boolean;
  onToggleTheme: () => void;
  onDataChanged: () => Promise<void>;
}

const COLOR_SWATCHES = [
  "#0F7B55",
  "#2563EB",
  "#D97706",
  "#7C3AED",
  "#DC2626",
  "#DB2777",
  "#0891B2",
  "#4B5563",
];

export function Settings({
  data,
  dark,
  onToggleTheme,
  onDataChanged,
}: SettingsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState<string>("coffee");
  const [newCatColor, setNewCatColor] = useState<string>(COLOR_SWATCHES[0]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function notify(msg: string) {
    setError(null);
    setStatusMsg(msg);
  }

  async function handleCurrencyChange(nextCurrency: string) {
    try {
      await updateSetting("currency", nextCurrency);
      await onDataChanged();
      notify(`Currency updated to ${nextCurrency}.`);
    } catch (err) {
      setError(String(err));
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) {
      setError("Enter a category name.");
      return;
    }
    try {
      const created = await createCategory(
        newCatName.trim(),
        newCatIcon,
        newCatColor,
      );
      setNewCatName("");
      await onDataChanged();
      notify(`Added category "${created.name}".`);
    } catch (err) {
      setError(String(err));
    }
  }

  async function handleRemoveCategory(id: number, name: string) {
    try {
      await deleteCategory(id);
      await onDataChanged();
      notify(`Removed category "${name}".`);
    } catch (err) {
      setError(String(err));
    }
  }

  async function handleExportDownload() {
    try {
      const json = await exportData();
      const filename = `minto-backup-${todayIsoDate()}.json`;
      const blob = new Blob([json], { type: "application/json" });

      // If running on mobile with Web Share file support, offer native share sheet
      const file = new File([blob], filename, { type: "application/json" });
      if (
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: "Minto Expense Backup",
        });
        notify("Backup shared.");
        return;
      }

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      notify(`Exported ${filename}.`);
    } catch (err) {
      setError(String(err));
    }
  }

  async function handleCopyBackup() {
    try {
      const json = await exportData();
      await navigator.clipboard.writeText(json);
      notify("Backup JSON copied to clipboard.");
    } catch (err) {
      setError(String(err));
    }
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const summary = await importData(text);
      await onDataChanged();
      notify(
        `Imported ${summary.expensesImported} expense(s) and ${summary.categoriesImported} new category(s).`,
      );
    } catch (err) {
      setError(String(err));
    }
  }

  async function handleConfirmClear() {
    try {
      await clearAllData();
      setConfirmReset(false);
      await onDataChanged();
      notify("All expenses cleared and starter categories restored.");
    } catch (err) {
      setError(String(err));
    }
  }

  return (
    <div className="space-y-4 py-2">
      {/* Feedback Banner */}
      {statusMsg && !error && (
        <div
          className="flex items-center gap-2 text-xs font-medium px-3 py-2.5 rounded-xl border"
          style={{
            backgroundColor: "var(--accent-mint-soft)",
            borderColor: "var(--accent-mint)",
          }}
        >
          <Check
            className="w-3.5 h-3.5 shrink-0"
            style={{ color: "var(--accent-mint)" }}
          />
          <span>{statusMsg}</span>
        </div>
      )}
      {error && (
        <div className="text-xs text-red-600 dark:text-red-400 px-3 py-2.5 rounded-xl border border-red-300 dark:border-red-800">
          {error}
        </div>
      )}

      {/* Preferences: Currency & Theme */}
      <section
        className="p-4 rounded-2xl border space-y-4"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-rule)",
        }}
      >
        <h2 className="text-sm font-medium">Preferences</h2>

        <div className="space-y-1.5">
          <label
            htmlFor="currency-select"
            className="block text-xs"
            style={{ color: "var(--ink-secondary)" }}
          >
            Currency
          </label>
          <select
            id="currency-select"
            value={data.settings.currency}
            onChange={(e) => void handleCurrencyChange(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none cursor-pointer"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderColor: "var(--border-rule)",
              color: "var(--ink-primary)",
            }}
          >
            {Object.entries(CURRENCIES).map(([code, info]) => (
              <option key={code} value={code}>
                {info.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div>
            <p className="text-sm font-medium">Appearance</p>
            <p
              className="text-xs"
              style={{ color: "var(--ink-secondary)" }}
            >
              {dark ? "Dark pine ledger" : "Light paper ledger"}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="px-3.5 py-2 rounded-xl border text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderColor: "var(--border-rule)",
            }}
          >
            Switch to {dark ? "Light" : "Dark"}
          </button>
        </div>
      </section>

      {/* Manage Categories */}
      <section
        className="p-4 rounded-2xl border space-y-3.5"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-rule)",
        }}
      >
        <h2 className="text-sm font-medium">Manage categories</h2>

        <ul className="divide-y" style={{ borderColor: "var(--border-rule)" }}>
          {data.categories.map((cat) => (
            <li
              key={cat.id}
              className="flex items-center justify-between py-2 text-xs"
              style={{ borderColor: "var(--border-rule)" }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    color: cat.color,
                  }}
                >
                  <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                </span>
                <span className="font-medium">{cat.name}</span>
              </div>

              <button
                type="button"
                onClick={() => void handleRemoveCategory(cat.id, cat.name)}
                aria-label={`Delete ${cat.name}`}
                className="p-1.5 rounded-lg hover:opacity-75 cursor-pointer"
                style={{ color: "var(--ink-secondary)" }}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>

        {/* Add Custom Category Form */}
        <form
          onSubmit={(e) => void handleAddCategory(e)}
          className="pt-3 border-t space-y-3"
          style={{ borderColor: "var(--border-rule)" }}
        >
          <p
            className="text-xs font-medium"
            style={{ color: "var(--ink-secondary)" }}
          >
            Add custom category
          </p>

          <div className="grid grid-cols-[1fr_auto] gap-2">
            <input
              type="text"
              maxLength={28}
              placeholder="Category name (e.g. Coffee)"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="px-3 py-2 rounded-xl border text-xs focus:outline-none"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-rule)",
              }}
            />
            <select
              value={newCatIcon}
              onChange={(e) => setNewCatIcon(e.target.value)}
              aria-label="Category icon"
              className="px-2.5 py-2 rounded-xl border text-xs focus:outline-none cursor-pointer"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-rule)",
                color: "var(--ink-primary)",
              }}
            >
              {CATEGORY_ICON_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setNewCatColor(hex)}
                  aria-label={`Select color ${hex}`}
                  className="w-5 h-5 rounded-full cursor-pointer transition-transform"
                  style={{
                    backgroundColor: hex,
                    transform: newCatColor === hex ? "scale(1.18)" : "scale(1)",
                    outline:
                      newCatColor === hex
                        ? "2px solid var(--ink-primary)"
                        : "none",
                    outlineOffset: "2px",
                  }}
                />
              ))}
            </div>

            <button
              type="submit"
              className="py-2 px-3.5 rounded-xl text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: "var(--accent-mint)" }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </form>
      </section>

      {/* Data Backup & Reset */}
      <section
        className="p-4 rounded-2xl border space-y-3"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-rule)",
        }}
      >
        <h2 className="text-sm font-medium">Local data &amp; backup</h2>
        <p
          className="text-xs leading-relaxed"
          style={{ color: "var(--ink-secondary)" }}
        >
          Everything stays offline in SQLite on this device. Export a JSON
          backup anytime to move or archive your ledger.
        </p>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleExportDownload()}
            className="py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderColor: "var(--border-rule)",
            }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderColor: "var(--border-rule)",
            }}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => void handleCopyBackup()}
          className="w-full py-2 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-rule)",
            color: "var(--ink-secondary)",
          }}
        >
          <Copy className="w-3.5 h-3.5" />
          <span>Copy backup JSON to clipboard</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={(e) => void handleImportFile(e)}
          className="hidden"
        />

        <div
          className="pt-3 border-t"
          style={{ borderColor: "var(--border-rule)" }}
        >
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-2.5 px-3 rounded-xl border border-red-300 dark:border-red-900 text-xs font-medium text-red-600 dark:text-red-400 cursor-pointer"
            >
              Clear all data
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                Delete all recorded expenses and reset categories to defaults?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleConfirmClear()}
                  className="py-2 px-3 rounded-xl bg-red-600 text-white text-xs font-medium cursor-pointer"
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-rule)",
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
