import { invoke, isTauri } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import type {
  AnalyticsData,
  AnalyticsPeriod,
  AppSettings,
  BootstrapData,
  Category,
  ExpenseWithCategory,
  ImportSummary,
  NewExpenseInput,
} from "../types";

export { isTauri };

export const CURRENCIES: Record<
  string,
  { symbol: string; label: string; locale: string }
> = {
  INR: { symbol: "₹", label: "Indian Rupee (₹ INR)", locale: "en-IN" },
  USD: { symbol: "$", label: "US Dollar ($ USD)", locale: "en-US" },
  EUR: { symbol: "€", label: "Euro (€ EUR)", locale: "de-DE" },
  GBP: { symbol: "£", label: "British Pound (£ GBP)", locale: "en-GB" },
  CAD: { symbol: "CA$", label: "Canadian Dollar (CA$ CAD)", locale: "en-CA" },
  AUD: { symbol: "A$", label: "Australian Dollar (A$ AUD)", locale: "en-AU" },
};

export function getCurrencySymbol(currencyCode = "INR"): string {
  return (CURRENCIES[currencyCode] ?? CURRENCIES.INR).symbol;
}

export function formatMoney(amountMinor: number, currencyCode = "INR"): string {
  const code = currencyCode in CURRENCIES ? currencyCode : "INR";
  const info = CURRENCIES[code];
  const major = amountMinor / 100;
  return new Intl.NumberFormat(info.locale, {
    style: "currency",
    currency: code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(major);
}

export function formatCompactMoney(
  amountMinor: number,
  currencyCode = "INR",
): string {
  const code = currencyCode in CURRENCIES ? currencyCode : "INR";
  const info = CURRENCIES[code];
  const major = amountMinor / 100;
  if (Math.abs(major) >= 1000) {
    return new Intl.NumberFormat(info.locale, {
      style: "currency",
      currency: code,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(major);
  }
  return new Intl.NumberFormat(info.locale, {
    style: "currency",
    currency: code,
    maximumFractionDigits: 0,
  }).format(major);
}

/**
 * Parses a decimal string like "250" or "250.5" into integer minor units (25000, 25050).
 * Returns 0 if empty or invalid.
 */
export function parseAmountToMinor(raw: string): number {
  const cleaned = raw.trim();
  if (!cleaned) return 0;
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return 0;
  const [wholePart, fracPart = ""] = cleaned.split(".");
  const whole = Number.parseInt(wholePart, 10);
  const paddedFrac = (fracPart + "00").slice(0, 2);
  const frac = Number.parseInt(paddedFrac, 10);
  if (Number.isNaN(whole) || Number.isNaN(frac)) return 0;
  return whole * 100 + frac;
}

export function todayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function openExternalLink(url: string): Promise<void> {
  if (isTauri()) {
    await openUrl(url);
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export async function getBootstrapData(): Promise<BootstrapData> {
  return invoke<BootstrapData>("get_bootstrap_data");
}

export async function addExpense(
  input: NewExpenseInput,
): Promise<ExpenseWithCategory> {
  return invoke<ExpenseWithCategory>("add_expense", { input });
}

export async function deleteExpense(id: number): Promise<void> {
  return invoke<void>("delete_expense", { id });
}

export async function getAnalytics(
  period: AnalyticsPeriod,
): Promise<AnalyticsData> {
  return invoke<AnalyticsData>("get_analytics", { period });
}

export async function createCategory(
  name: string,
  icon: string,
  color: string,
): Promise<Category> {
  return invoke<Category>("create_category", { name, icon, color });
}

export async function deleteCategory(id: number): Promise<void> {
  return invoke<void>("delete_category", { id });
}

export async function updateSetting(
  key: "currency" | "theme",
  value: string,
): Promise<AppSettings> {
  return invoke<AppSettings>("update_setting", { key, value });
}

export async function exportData(): Promise<string> {
  return invoke<string>("export_data");
}

export async function importData(jsonPayload: string): Promise<ImportSummary> {
  return invoke<ImportSummary>("import_data", { jsonPayload });
}

export async function clearAllData(): Promise<void> {
  return invoke<void>("clear_all_data");
}
