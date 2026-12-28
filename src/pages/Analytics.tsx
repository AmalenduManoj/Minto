import { useEffect, useMemo, useState } from "react";
import { Check, Clock, Layers, Trash2 } from "lucide-react";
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
  Category,
  ExpenseWithCategory,
} from "../types";

interface AnalyticsProps {
  currency: string;
  categories: Category[];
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
  categories,
  recentExpenses,
  onDataChanged,
}: AnalyticsProps) {
  const [view, setView] = useState<AnalyticsTab>("overview");
  const [period, setPeriod] = useState<AnalyticsPeriod>("weekly");
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [selectedCatIds, setSelectedCatIds] = useState<number[]>([]);
  const [didInitSelection, setDidInitSelection] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setError(null);
        const res = await getAnalytics(period);
        if (!active) return;
        setAnalytics(res);

        // On initial open, pre-select the top 2 active categories (or first 2 categories)
        if (!didInitSelection) {
          if (res.byCategory.length > 0) {
            setSelectedCatIds(
              res.byCategory.slice(0, 2).map((c) => c.categoryId),
            );
          } else if (categories.length > 0) {
            setSelectedCatIds(categories.slice(0, 2).map((c) => c.id));
          }
          setDidInitSelection(true);
        }
      } catch (err) {
        if (active) setError(String(err));
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [categories, didInitSelection, period, recentExpenses]);

  function toggleCombinedCategory(id: number) {
    setSelectedCatIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function selectAllCategories() {
    setSelectedCatIds(categories.map((c) => c.id));
  }

  function clearSelectedCategories() {
    setSelectedCatIds([]);
  }

  const selectedCategories = useMemo(
    () => categories.filter((c) => selectedCatIds.includes(c.id)),
    [categories, selectedCatIds],
  );

  // Combined totals for the selected categories in the active period
  const combinedStats = useMemo(() => {
    if (!analytics || selectedCatIds.length === 0) {
      return { totalMinor: 0, expenseCount: 0, sharePercent: 0 };
    }
    const matching = analytics.byCategory.filter((c) =>
      selectedCatIds.includes(c.categoryId),
    );
    const totalMinor = matching.reduce((acc, c) => acc + c.totalMinor, 0);
    const expenseCount = matching.reduce((acc, c) => acc + c.expenseCount, 0);
    const sharePercent =
      analytics.totalMinor > 0
        ? Math.round((totalMinor / analytics.totalMinor) * 1000) / 10
        : 0;
    return { totalMinor, expenseCount, sharePercent };
  }, [analytics, selectedCatIds]);

  // Build Recharts rows for the combined stacked bar chart
  const combinedChartData = useMemo(() => {
    if (!analytics) return [];
    return analytics.trend.map((pt) => {
      const row: Record<string, string | number> = {
        date: pt.date,
        label: pt.label,
      };
      let combinedDayTotal = 0;
      for (const cat of selectedCategories) {
        const val = pt.byCategory?.[String(cat.id)] ?? 0;
        row[`cat_${cat.id}`] = val;
        combinedDayTotal += val;
      }
      row.combinedTotal = combinedDayTotal;
      return row;
    });
  }, [analytics, selectedCategories]);

  const hasCombinedActivity = useMemo(
    () => combinedChartData.some((row) => Number(row.combinedTotal) > 0),
    [combinedChartData],
  );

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

          {/* Overall Spending Trend Chart */}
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

          {/* Combine 1 or More Categories Chart Section */}
          <section
            className="p-4 rounded-2xl border space-y-3.5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-rule)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers
                  className="w-4 h-4 shrink-0"
                  style={{ color: "var(--accent-mint)" }}
                />
                <h2 className="text-sm font-medium">Combine categories</h2>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={selectAllCategories}
                  className="hover:underline cursor-pointer"
                  style={{ color: "var(--accent-mint)" }}
                >
                  All
                </button>
                <span style={{ color: "var(--border-rule)" }}>|</span>
                <button
                  type="button"
                  onClick={clearSelectedCategories}
                  className="hover:underline cursor-pointer"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Multi-select Category Pills */}
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const active = selectedCatIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleCombinedCategory(cat.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active
                        ? "var(--accent-mint-soft)"
                        : "var(--bg-subtle)",
                      borderColor: active
                        ? cat.color
                        : "var(--border-rule)",
                      color: active
                        ? "var(--ink-primary)"
                        : "var(--ink-secondary)",
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span>{cat.name}</span>
                    {active && (
                      <Check
                        className="w-3 h-3 shrink-0"
                        style={{ color: cat.color }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Combined Total Summary */}
            <div
              className="flex items-baseline justify-between px-3.5 py-2.5 rounded-xl border"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-rule)",
              }}
            >
              <div>
                <p
                  className="text-[11px]"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  {selectedCategories.length === 0
                    ? "Select 1 or more categories above"
                    : selectedCategories.length === 1
                      ? `${selectedCategories[0].name} (${activeTab.label.toLowerCase()})`
                      : `${selectedCategories.length} categories combined`}
                </p>
                <p className="text-xl font-semibold tracking-tight tabular-nums mt-0.5">
                  {formatMoney(combinedStats.totalMinor, currency)}
                </p>
              </div>
              {selectedCategories.length > 0 && (
                <div className="text-right tabular-nums">
                  <span className="block text-xs font-semibold">
                    {combinedStats.sharePercent}%
                  </span>
                  <span
                    className="block text-[11px]"
                    style={{ color: "var(--ink-secondary)" }}
                  >
                    of period ({combinedStats.expenseCount})
                  </span>
                </div>
              )}
            </div>

            {/* Combined Stacked Bar Chart */}
            <div className="h-44 w-full">
              {selectedCategories.length === 0 ? (
                <div
                  className="h-full flex items-center justify-center text-xs rounded-xl border px-4 text-center"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-rule)",
                    color: "var(--ink-secondary)",
                  }}
                >
                  Tap one or more categories above to plot their combined
                  spending.
                </div>
              ) : hasCombinedActivity ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={combinedChartData}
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
                      formatter={(value: number, name: string) => {
                        const catId = Number(name.replace("cat_", ""));
                        const catObj = categories.find((c) => c.id === catId);
                        return [
                          formatMoney(value, currency),
                          catObj?.name ?? name,
                        ];
                      }}
                      labelFormatter={(_, payload) => {
                        const row = payload?.[0]?.payload;
                        if (!row) return "";
                        return `${row.date} · Combined ${formatMoney(Number(row.combinedTotal ?? 0), currency)}`;
                      }}
                    />
                    {selectedCategories.map((cat) => (
                      <Bar
                        key={cat.id}
                        stackId="combined"
                        dataKey={`cat_${cat.id}`}
                        fill={cat.color}
                        radius={[3, 3, 0, 0]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div
                  className="h-full flex items-center justify-center text-xs rounded-xl border px-4 text-center"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-rule)",
                    color: "var(--ink-secondary)",
                  }}
                >
                  No spending recorded for the selected{" "}
                  {selectedCategories.length === 1 ? "category" : "categories"}{" "}
                  in this window.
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
