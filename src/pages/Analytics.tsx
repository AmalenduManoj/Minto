import { useEffect, useState } from "react";
import { Clock, Trash2 } from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CategoryIcon } from "../components/CategoryIcon";
import {
  deleteExpense,
  formatCompactMoney,
  formatMoney,
  getAnalytics,
} from "../lib/api";
import type {
  AnalyticsData,
  AnalyticsPeriod,
  ExpenseWithCategory,
} from "../types";

interface AnalyticsProps {
  currency: string;
  recentExpenses: ExpenseWithCategory[];
  onDataChanged: () => Promise<void>;
}

type AnalyticsTab = "overview" | "history";

const PERIOD_TABS: { key: AnalyticsPeriod; label: string; subtitle: string }[] =
  [
    { key: "daily", label: "Daily", subtitle: "Spent today" },
    { key: "weekly", label: "Weekly", subtitle: "Last 7 days" },
    { key: "monthly", label: "Monthly", subtitle: "Last 30 days" },
  ];

function formatExpenseTimestamp(spentAt: string, createdAt: string): string {
  const parsed = new Date(createdAt);
  if (!Number.isNaN(parsed.getTime())) {
    return new Intl.DateTimeFormat(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(parsed);
  }
  return spentAt;
}

export function Analytics({
  currency,
  recentExpenses,
  onDataChanged,
}: AnalyticsProps) {
  const [view, setView] = useState<AnalyticsTab>("overview");
  const [period, setPeriod] = useState<AnalyticsPeriod>("weekly");
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setError(null);
        const res = await getAnalytics(period);
        if (active) setAnalytics(res);
      } catch (err) {
        if (active) setError(String(err));
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [period, recentExpenses]);

  async function handleDelete(id: number) {
    try {
      await deleteExpense(id);
      await onDataChanged();
    } catch (err) {
      setError(String(err));
    }
  }

  const activeTab =
    PERIOD_TABS.find((tab) => tab.key === period) ?? PERIOD_TABS[1];

  return (
    <div className="space-y-4 py-2">
      {/* Top View Mode Switcher: Overview | History */}
      <div
        className="grid grid-cols-2 gap-1 p-1 rounded-xl border"
        style={{
          backgroundColor: "var(--bg-subtle)",
          borderColor: "var(--border-rule)",
        }}
      >
        <button
          type="button"
          onClick={() => setView("overview")}
          className="py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor:
              view === "overview" ? "var(--bg-surface)" : "transparent",
            color:
              view === "overview"
                ? "var(--ink-primary)"
                : "var(--ink-secondary)",
          }}
        >
          Overview
        </button>
        <button
          type="button"
          onClick={() => setView("history")}
          className="py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer tabular-nums"
          style={{
            backgroundColor:
              view === "history" ? "var(--bg-surface)" : "transparent",
            color:
              view === "history"
                ? "var(--ink-primary)"
                : "var(--ink-secondary)",
          }}
        >
          History ({recentExpenses.length})
        </button>
      </div>

      {view === "overview" ? (
        <>
          {/* Period Switcher */}
          <div
            className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-rule)",
            }}
          >
            {PERIOD_TABS.map((tab) => {
              const active = tab.key === period;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPeriod(tab.key)}
                  className="py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? "var(--accent-mint-soft)"
                      : "transparent",
                    color: active
                      ? "var(--ink-primary)"
                      : "var(--ink-secondary)",
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Period Hero Summary */}
          <section
            className="p-4 rounded-2xl border space-y-3"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-rule)",
            }}
          >
            <div>
              <p
                className="text-xs font-medium"
                style={{ color: "var(--ink-secondary)" }}
              >
                {activeTab.subtitle}
              </p>
              <div className="flex items-baseline justify-between mt-1">
                <h1 className="text-3xl font-semibold tracking-tight tabular-nums">
                  {formatMoney(analytics?.totalMinor ?? 0, currency)}
                </h1>
                <span
                  className="text-xs tabular-nums"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  {analytics?.expenseCount ?? 0}{" "}
                  {analytics?.expenseCount === 1 ? "entry" : "entries"}
                </span>
              </div>
            </div>

            {/* Overview Strip: Today / Month / All-time */}
            <div
              className="grid grid-cols-3 gap-2 pt-3 border-t text-xs"
              style={{ borderColor: "var(--border-rule)" }}
            >
              <div>
                <span
                  className="block text-[11px]"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  Today
                </span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(analytics?.todayTotalMinor ?? 0, currency)}
                </span>
              </div>
              <div>
                <span
                  className="block text-[11px]"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  This month
                </span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(analytics?.monthTotalMinor ?? 0, currency)}
                </span>
              </div>
              <div>
                <span
                  className="block text-[11px]"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  Total
                </span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(analytics?.allTimeTotalMinor ?? 0, currency)}
                </span>
              </div>
            </div>
          </section>

          {/* Spending Trend Chart */}
          <section
            className="p-4 rounded-2xl border space-y-3"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-rule)",
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">Spending trend</h2>
              <span
                className="text-xs"
                style={{ color: "var(--ink-secondary)" }}
              >
                {period === "monthly" ? "30 days" : "7 days"}
              </span>
            </div>

            <div className="h-44 w-full">
              {analytics && analytics.trend.some((pt) => pt.totalMinor > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.trend}
                    margin={{ top: 6, right: 4, left: -16, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      interval={period === "monthly" ? 5 : 0}
                      tick={{ fontSize: 11, fill: "var(--ink-secondary)" }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val: number) =>
                        val === 0 ? "0" : formatCompactMoney(val, currency)
                      }
                      tick={{ fontSize: 10, fill: "var(--ink-secondary)" }}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--bg-subtle)" }}
                      contentStyle={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-rule)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                      formatter={(value: number) => [
                        formatMoney(value, currency),
                        "Spent",
                      ]}
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.date ?? ""
                      }
                    />
                    <Bar
                      dataKey="totalMinor"
                      fill="var(--accent-mint)"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div
                  className="h-full flex items-center justify-center text-xs rounded-xl border"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-rule)",
                    color: "var(--ink-secondary)",
                  }}
                >
                  Add expenses to see your spending trend over time.
                </div>
              )}
            </div>
          </section>

          {/* Category Breakdown */}
          <section
            className="p-4 rounded-2xl border space-y-3"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-rule)",
            }}
          >
            <h2 className="text-sm font-medium">Category breakdown</h2>

            {!analytics || analytics.byCategory.length === 0 ? (
              <p
                className="text-xs py-2"
                style={{ color: "var(--ink-secondary)" }}
              >
                No category activity in this period.
              </p>
            ) : (
              <ul className="space-y-3">
                {analytics.byCategory.map((cat) => (
                  <li key={cat.categoryId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-6 h-6 rounded-md flex items-center justify-center"
                          style={{
                            backgroundColor: "var(--bg-subtle)",
                            color: cat.categoryColor,
                          }}
                        >
                          <CategoryIcon
                            name={cat.categoryIcon}
                            className="w-3.5 h-3.5"
                          />
                        </span>
                        <span className="font-medium">{cat.categoryName}</span>
                      </div>
                      <div className="tabular-nums">
                        <span className="font-semibold">
                          {formatMoney(cat.totalMinor, currency)}
                        </span>
                        <span
                          className="ml-1.5"
                          style={{ color: "var(--ink-secondary)" }}
                        >
                          ({cat.percentage}%)
                        </span>
                      </div>
                    </div>
                    <div
                      className="h-1.5 w-full rounded-full overflow-hidden"
                      style={{ backgroundColor: "var(--bg-subtle)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.max(cat.percentage, 3)}%`,
                          backgroundColor: cat.categoryColor,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : (
        /* Dedicated Expense History Ledger */
        <section className="space-y-2.5">
          {recentExpenses.length === 0 ? (
            <div
              className="p-8 rounded-2xl border text-center space-y-2"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-rule)",
              }}
            >
              <Clock
                className="w-6 h-6 mx-auto"
                style={{ color: "var(--ink-secondary)" }}
              />
              <p className="text-sm font-medium">No expense history yet</p>
              <p
                className="text-xs"
                style={{ color: "var(--ink-secondary)" }}
              >
                Expenses you add on the Home screen will appear here with their
                date, time, and note.
              </p>
            </div>
          ) : (
            <ul
              className="rounded-2xl border divide-y overflow-hidden"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-rule)",
              }}
            >
              {recentExpenses.map((exp) => (
                <li
                  key={exp.id}
                  className="flex items-center justify-between px-3.5 py-3 text-xs"
                  style={{ borderColor: "var(--border-rule)" }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: "var(--bg-subtle)",
                        color: exp.categoryColor,
                      }}
                    >
                      <CategoryIcon
                        name={exp.categoryIcon}
                        className="w-4 h-4"
                      />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-medium text-sm leading-tight truncate">
                        {exp.categoryName}
                      </p>
                      {exp.note && (
                        <p
                          className="text-xs truncate"
                          style={{ color: "var(--ink-primary)" }}
                        >
                          {exp.note}
                        </p>
                      )}
                      <p
                        className="text-[11px] tabular-nums"
                        style={{ color: "var(--ink-secondary)" }}
                      >
                        {formatExpenseTimestamp(exp.spentAt, exp.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <span className="font-semibold text-sm tabular-nums">
                      {formatMoney(exp.amountMinor, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDelete(exp.id)}
                      aria-label="Delete expense"
                      className="p-1.5 rounded-lg hover:opacity-75 cursor-pointer"
                      style={{ color: "var(--ink-secondary)" }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {error && (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}
