import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { AmountInput } from "../components/AmountInput";
import {
  CategorySelector,
  getMiddleCategoryIndex,
} from "../components/CategorySelector";
import { addExpense, formatMoney, parseAmountToMinor } from "../lib/api";
import type { BootstrapData, Category } from "../types";

interface HomeProps {
  data: BootstrapData;
  onDataChanged: () => Promise<void>;
}

function getMiddleCategoryId(categories: Category[]): number | null {
  if (categories.length === 0) return null;
  return categories[getMiddleCategoryIndex(categories.length)]?.id ?? null;
}

export function Home({ data, onDataChanged }: HomeProps) {
  const [amountText, setAmountText] = useState("");
  const [note, setNote] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    () => getMiddleCategoryId(data.categories),
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (data.categories.length === 0) {
      setSelectedCategoryId(null);
      return;
    }
    const stillExists = data.categories.some(
      (cat) => cat.id === selectedCategoryId,
    );
    if (!stillExists) {
      setSelectedCategoryId(getMiddleCategoryId(data.categories));
    }
  }, [data.categories, selectedCategoryId]);

  const currency = data.settings.currency;
  const amountMinor = parseAmountToMinor(amountText);

  async function handleSave() {
    setError(null);
    if (amountMinor <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    if (selectedCategoryId === null) {
      setError("Select a category first.");
      return;
    }

    setSaving(true);
    try {
      const saved = await addExpense({
        amountMinor,
        categoryId: selectedCategoryId,
        note: note.trim() || undefined,
      });
      setAmountText("");
      setNote("");
      setFeedback(
        `Saved ${formatMoney(saved.amountMinor, currency)} to ${saved.categoryName}`,
      );
      await onDataChanged();
    } catch (err) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 2400);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  return (
    <div className="min-h-full flex flex-col justify-center gap-5 py-3">
      {/* Amount Hero + Inline Note below "Enter amount" */}
      <AmountInput
        value={amountText}
        note={note}
        currency={currency}
        onChange={(val) => {
          setAmountText(val);
          if (error) setError(null);
        }}
        onNoteChange={setNote}
        onSubmit={() => void handleSave()}
      />

      {/* Borderless Vertical Category Wheel (starts in the middle category) */}
      <CategorySelector
        categories={data.categories}
        selectedId={selectedCategoryId}
        onSelect={setSelectedCategoryId}
      />

      {/* Save CTA + Quiet Confirmation */}
      <div className="space-y-2.5">
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="w-full py-3.5 px-4 rounded-xl font-medium text-white transition-opacity hover:opacity-95 active:opacity-90 disabled:opacity-50 cursor-pointer text-sm"
          style={{ backgroundColor: "var(--accent-mint)" }}
        >
          {saving ? "Saving..." : "Save expense"}
        </button>

        {error && (
          <p className="text-xs text-red-600 dark:text-red-400 text-center">
            {error}
          </p>
        )}

        {feedback && !error && (
          <div
            className="flex items-center justify-center gap-2 text-xs font-medium px-3 py-2 rounded-xl border"
            style={{
              backgroundColor: "var(--accent-mint-soft)",
              borderColor: "var(--accent-mint)",
            }}
          >
            <Check
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: "var(--accent-mint)" }}
            />
            <span>{feedback}</span>
          </div>
        )}
      </div>
    </div>
  );
}
