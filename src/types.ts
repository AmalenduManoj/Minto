export type AnalyticsPeriod = "daily" | "weekly" | "monthly";

export interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
  sortOrder: number;
  isDefault: boolean;
}

export interface ExpenseWithCategory {
  id: number;
  amountMinor: number;
  categoryId: number;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  note: string;
  spentAt: string;
  createdAt: string;
}

export interface NewExpenseInput {
  amountMinor: number;
  categoryId: number;
  note?: string;
  spentAt?: string;
}

export interface AppSettings {
  currency: string;
  theme: "light" | "dark";
}

export interface BootstrapData {
  categories: Category[];
  recentExpenses: ExpenseWithCategory[];
  todayTotalMinor: number;
  weekTotalMinor: number;
  monthTotalMinor: number;
  allTimeTotalMinor: number;
  settings: AppSettings;
}

export interface CategorySpend {
  categoryId: number;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  totalMinor: number;
  expenseCount: number;
  percentage: number;
}

export interface TrendPoint {
  date: string;
  label: string;
  totalMinor: number;
  byCategory: Record<string, number>;
}

export interface AnalyticsData {
  period: AnalyticsPeriod;
  totalMinor: number;
  expenseCount: number;
  todayTotalMinor: number;
  weekTotalMinor: number;
  monthTotalMinor: number;
  allTimeTotalMinor: number;
  byCategory: CategorySpend[];
  trend: TrendPoint[];
}

export interface ImportSummary {
  categoriesImported: number;
  expensesImported: number;
}
