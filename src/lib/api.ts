import { invoke, isTauri } from "@tauri-apps/api/core";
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
  INR: { symbol: "₹", label: "Indian Rupee (₹)", locale: "en-IN" },
  USD: { symbol: "$", label: "US Dollar ($)", locale: "en-US" },
  EUR: { symbol: "€", label: "Euro (€)", locale: "de-DE" },
  GBP: { symbol: "£", label: "British Pound (£)", locale: "en-GB" },
};

export function formatMoney(amountMinor: number, currencyCode = "INR"): string {
  const info = CURRENCIES[currencyCode] ?? CURRENCIES.INR;
  const major = amountMinor / 100;
  return new Intl.NumberFormat(info.locale, {
    style: "currency",
    currency: currencyCode in CURRENCIES ? currencyCode : "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(major);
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
