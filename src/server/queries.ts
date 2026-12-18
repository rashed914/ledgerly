import "server-only";

import { and, asc, count, desc, eq, gte, like, lte, or, sum, type SQL } from "drizzle-orm";
import { cache } from "react";

import { db } from "@/db";
import { withRetry } from "@/db/resilience";
import { budget, category, transaction } from "@/db/schema";
import {
  buildCumulativeSeries,
  buildInsights,
  CATEGORY_SMOOTHING,
  forecastMonthEnd,
  forecastNextMonth,
  patternFromCumulative,
  type AnalyticsTransaction,
  type CategoryRef,
} from "@/lib/analytics";
import {
  addMonths,
  dayOfMonth,
  daysInMonth,
  monthOf,
  monthProgress,
  monthRange,
  monthsBetween,
} from "@/lib/dates";

/* -------------------------------------------------------------------------- */
/*                                 Categories                                 */
/* -------------------------------------------------------------------------- */

/** Columns the app shows; timestamps and the owner id are never needed. */
const categoryColumns = {
  id: category.id,
  name: category.name,
  nameAr: category.nameAr,
  type: category.type,
  color: category.color,
  icon: category.icon,
};
export type CategoryListItem = {
  id: string;
  name: string;
  nameAr: string | null;
  type: "income" | "expense";
  color: string;
  icon: string;
};

/**
 * A user's categories. Wrapped in React `cache` so pages and the queries they
 * call share one database read per request instead of repeating it.
 */
export const getCategories = cache(async (userId: string): Promise<CategoryListItem[]> => {
  return withRetry(() =>
    db
      .select(categoryColumns)
      .from(category)
      .where(eq(category.userId, userId))
      .orderBy(asc(category.type), asc(category.name)),
  );
});

export async function getCategoriesWithUsage(userId: string) {
  const [categories, usage] = await Promise.all([
    getCategories(userId),
    withRetry(() =>
      db
        .select({ categoryId: transaction.categoryId, count: count() })
        .from(transaction)
        .where(eq(transaction.userId, userId))
        .groupBy(transaction.categoryId),
    ),
  ]);
  const counts = new Map(usage.map((u) => [u.categoryId, u.count]));
  return categories.map((c) => ({ ...c, transactionCount: counts.get(c.id) ?? 0 }));
}

/* -------------------------------------------------------------------------- */
/*                                Transactions                                */
/* -------------------------------------------------------------------------- */

export type TransactionFilters = {
  month?: string;
  type?: "income" | "expense";
  categoryId?: string;
  q?: string;
  page?: number;
  pageSize?: number;
};

function transactionWhere(userId: string, filters: TransactionFilters) {
  const conditions: SQL[] = [eq(transaction.userId, userId)];
  if (filters.month) {
    const { start, end } = monthRange(filters.month);
    conditions.push(gte(transaction.date, start), lte(transaction.date, end));
  }
  if (filters.type) conditions.push(eq(transaction.type, filters.type));
  if (filters.categoryId) {
    conditions.push(eq(transaction.categoryId, filters.categoryId));
  }
  if (filters.q) {
    const pattern = `%${filters.q.replace(/[%_]/g, "\\$&")}%`;
    conditions.push(or(like(transaction.description, pattern), like(transaction.notes, pattern))!);
  }
  return and(...conditions);
}

export async function getTransactions(userId: string, filters: TransactionFilters) {
  const pageSize = filters.pageSize ?? 20;
  const page = Math.max(1, filters.page ?? 1);
  const where = transactionWhere(userId, filters);

  const [rows, totals] = await withRetry(() =>
    Promise.all([
      db
        .select({
          id: transaction.id,
          type: transaction.type,
          amount: transaction.amount,
          date: transaction.date,
          description: transaction.description,
          notes: transaction.notes,
          categoryId: transaction.categoryId,
          category: {
            id: category.id,
            name: category.name,
            nameAr: category.nameAr,
            color: category.color,
            icon: category.icon,
          },
        })
        .from(transaction)
        .leftJoin(category, eq(transaction.categoryId, category.id))
        .where(where)
        .orderBy(desc(transaction.date), desc(transaction.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      // One pass over the matching rows gives both the row count (for the
      // pages) and the income/expense totals, summed by the database.
      db
        .select({ type: transaction.type, count: count(), amount: sum(transaction.amount) })
        .from(transaction)
        .where(where)
        .groupBy(transaction.type),
    ]),
  );

  const summary = { income: 0, expense: 0 };
  let total = 0;
  for (const t of totals) {
    summary[t.type] = Number(t.amount ?? 0);
    total += t.count;
  }

  return {
    rows: rows.map((r) => ({ ...r, category: r.category?.id ? r.category : null })),
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    summary,
  };
}
export type TransactionRow = Awaited<ReturnType<typeof getTransactions>>["rows"][number];

/** An export is capped so one request can't hold an unbounded result in memory. */
export const MAX_EXPORT_ROWS = 20_000;

export async function getAllTransactionsForExport(userId: string, filters: TransactionFilters) {
  return withRetry(() =>
    db
      .select({
        date: transaction.date,
        type: transaction.type,
        description: transaction.description,
        category: category.name,
        amount: transaction.amount,
        notes: transaction.notes,
      })
      .from(transaction)
      .leftJoin(category, eq(transaction.categoryId, category.id))
      .where(transactionWhere(userId, filters))
      .orderBy(desc(transaction.date), desc(transaction.createdAt))
      .limit(MAX_EXPORT_ROWS),
  );
}

async function getTransactionsBetween(
  userId: string,
  start: string,
  end: string,
): Promise<AnalyticsTransaction[]> {
  return withRetry(() =>
    db
      .select({
        id: transaction.id,
        type: transaction.type,
        amount: transaction.amount,
        date: transaction.date,
        categoryId: transaction.categoryId,
        description: transaction.description,
      })
      .from(transaction)
      .where(
        and(
          eq(transaction.userId, userId),
          gte(transaction.date, start),
          lte(transaction.date, end),
        ),
      ),
  );
}

async function getBudgetRows(userId: string) {
  return withRetry(() =>
    db
      .select({ categoryId: budget.categoryId, amount: budget.amount, id: budget.id })
      .from(budget)
      .where(eq(budget.userId, userId)),
  );
}

function toCategoryMap(categories: CategoryListItem[]) {
  return new Map<string, CategoryRef>(
    categories.map((c) => [
      c.id,
      { id: c.id, name: c.name, nameAr: c.nameAr, color: c.color, icon: c.icon },
    ]),
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Dashboard                                 */
/* -------------------------------------------------------------------------- */

const HISTORY_MONTHS = 3;

export async function getDashboardData({
  userId,
  month,
  today,
}: {
  userId: string;
  month: string;
  today: string;
}) {
  const firstMonth = addMonths(month, -11);
  const [txs, categories, budgets] = await Promise.all([
    getTransactionsBetween(userId, monthRange(firstMonth).start, monthRange(month).end),
    getCategories(userId),
    getBudgetRows(userId),
  ]);
  const categoryMap = toCategoryMap(categories);
  const { elapsedDays, totalDays } = monthProgress(month, today);

  /* --- Monthly series (12 months) --- */
  const months = monthsBetween(firstMonth, month);
  const monthly = new Map(months.map((m) => [m, { month: m, income: 0, expenses: 0 }]));
  for (const t of txs) {
    const bucket = monthly.get(monthOf(t.date));
    if (!bucket) continue;
    if (t.type === "income") bucket.income += t.amount;
    else bucket.expenses += t.amount;
  }
  const monthlySeries = months.map((m) => {
    const b = monthly.get(m)!;
    return { ...b, net: b.income - b.expenses };
  });

  const current = monthly.get(month)!;
  const previous = monthly.get(addMonths(month, -1))!;

  /* --- Category breakdown --- */
  const monthTxs = txs.filter((t) => monthOf(t.date) === month);
  const byCategory = new Map<string | null, number>();
  for (const t of monthTxs) {
    if (t.type !== "expense") continue;
    byCategory.set(t.categoryId, (byCategory.get(t.categoryId) ?? 0) + t.amount);
  }
  const categoryBreakdown = [...byCategory.entries()]
    .map(([id, amount]) => {
      const ref = id ? categoryMap.get(id) : undefined;
      return {
        categoryId: id,
        name: ref?.name ?? "Uncategorized",
        nameAr: ref?.nameAr ?? null,
        color: ref?.color ?? "#94a3b8",
        icon: ref?.icon ?? "circle-ellipsis",
        amount,
        share: current.expenses > 0 ? amount / current.expenses : 0,
      };
    })
    .sort((a, b) => b.amount - a.amount);

  /* --- History (complete months before the analysed one) --- */
  const historyMonths = Array.from({ length: HISTORY_MONTHS }, (_, i) =>
    addMonths(month, -(i + 1)),
  ).filter((m) => (monthly.get(m)?.expenses ?? 0) > 0 || (monthly.get(m)?.income ?? 0) > 0);

  const historyExpenses = historyMonths.reduce((s, m) => s + monthly.get(m)!.expenses, 0);

  /* --- Cumulative daily spending --- */
  const dailyTotals = Array.from({ length: totalDays }, () => 0);
  for (const t of monthTxs) {
    if (t.type === "expense") dailyTotals[dayOfMonth(t.date) - 1] += t.amount;
  }
  let typical: number[] | undefined;
  if (historyMonths.length > 0) {
    typical = Array.from({ length: totalDays }, () => 0);
    for (const m of historyMonths) {
      const days = daysInMonth(m);
      const daily = Array.from({ length: days }, () => 0);
      for (const t of txs) {
        if (t.type === "expense" && monthOf(t.date) === m) {
          daily[dayOfMonth(t.date) - 1] += t.amount;
        }
      }
      let running = 0;
      for (let d = 0; d < totalDays; d++) {
        running += daily[d] ?? 0;
        typical[d] += running / historyMonths.length;
      }
    }
    typical = typical.map(Math.round);
  }
  /* --- Forecast --- */
  const spentToDate = monthTxs
    .filter((t) => t.type === "expense" && dayOfMonth(t.date) <= Math.max(elapsedDays, 0))
    .reduce((s, t) => s + t.amount, 0);
  const monthEnd = forecastMonthEnd({
    spentToDate,
    elapsedDays,
    totalDays,
    pattern: typical ? patternFromCumulative(typical, elapsedDays) : null,
  });

  const completeMonths = monthlySeries
    .filter((m) => m.month < month)
    .filter((m, i, arr) => m.expenses > 0 || arr.slice(0, i).some((x) => x.expenses > 0));
  const nextMonth = forecastNextMonth([
    ...completeMonths.map((m) => m.expenses),
    ...(elapsedDays === totalDays ? [] : [monthEnd.projected]),
  ]);

  const cumulative = buildCumulativeSeries({
    dailyTotals,
    totalDays,
    elapsedDays,
    dailyRate: monthEnd.dailyRate,
    comparison: typical,
  });

  /* --- Insights --- */
  const insights = buildInsights({
    month,
    today,
    transactions: txs,
    categories: categoryMap,
    budgets,
    lookbackMonths: HISTORY_MONTHS,
  }).map((insight) => {
    const nameAr = insight.categoryId ? categoryMap.get(insight.categoryId)?.nameAr : null;
    return nameAr ? { ...insight, values: { ...insight.values, categoryAr: nameAr } } : insight;
  });

  /* --- Budgets --- */
  const budgetProgress = budgets
    .map((b) => {
      const ref = categoryMap.get(b.categoryId);
      if (!ref) return null;
      const spent = byCategory.get(b.categoryId) ?? 0;
      const risk = insights.find((i) => i.id === `budget-at-risk:${b.categoryId}`);
      return {
        ...ref,
        budget: b.amount,
        spent,
        projected: risk?.kind === "budget-at-risk" ? (risk.amount ?? spent) : spent,
        ratio: b.amount > 0 ? spent / b.amount : 0,
      };
    })
    .filter((b): b is NonNullable<typeof b> => b !== null)
    .sort((a, b) => b.ratio - a.ratio);
  const budgetTotal = budgets.reduce((s, b) => s + b.amount, 0);

  /* --- Recent activity --- */
  const recent = [...monthTxs]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, 6)
    .map((t) => ({
      ...t,
      category: t.categoryId ? (categoryMap.get(t.categoryId) ?? null) : null,
    }));

  return {
    month,
    progress: { elapsedDays, totalDays },
    kpis: {
      income: current.income,
      expenses: current.expenses,
      net: current.income - current.expenses,
      savingsRate: current.income > 0 ? (current.income - current.expenses) / current.income : null,
      previousIncome: previous.income,
      previousExpenses: previous.expenses,
      previousNet: previous.income - previous.expenses,
    },
    monthlySeries,
    categoryBreakdown,
    cumulative,
    forecast: {
      ...monthEnd,
      spentToDate,
      nextMonth,
      nextMonthKey: addMonths(month, 1),
      budgetTotal,
      historicalMonthlyAverage:
        historyMonths.length > 0 ? Math.round(historyExpenses / historyMonths.length) : null,
    },
    budgets: budgetProgress,
    insights,
    recent,
    hasAnyData: txs.length > 0,
  };
}
export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

/* -------------------------------------------------------------------------- */
/*                                   Budgets                                  */
/* -------------------------------------------------------------------------- */

export async function getBudgetOverview({
  userId,
  month,
  today,
}: {
  userId: string;
  month: string;
  today: string;
}) {
  const historyStart = addMonths(month, -HISTORY_MONTHS);
  const [categories, budgets, txs] = await Promise.all([
    getCategories(userId),
    getBudgetRows(userId),
    getTransactionsBetween(userId, monthRange(historyStart).start, monthRange(month).end),
  ]);
  const { elapsedDays, totalDays } = monthProgress(month, today);

  const spent = new Map<string, number>();
  const history = new Map<string, number>();
  const historyToDate = new Map<string, number>();
  const historyMonths = new Set<string>();
  for (const t of txs) {
    if (t.type !== "expense" || !t.categoryId) continue;
    const m = monthOf(t.date);
    if (m === month) {
      if (dayOfMonth(t.date) <= elapsedDays) {
        spent.set(t.categoryId, (spent.get(t.categoryId) ?? 0) + t.amount);
      }
    } else {
      historyMonths.add(m);
      history.set(t.categoryId, (history.get(t.categoryId) ?? 0) + t.amount);
      if (dayOfMonth(t.date) <= elapsedDays) {
        historyToDate.set(t.categoryId, (historyToDate.get(t.categoryId) ?? 0) + t.amount);
      }
    }
  }
  const monthsOfHistory = historyMonths.size;
  const budgetByCategory = new Map(budgets.map((b) => [b.categoryId, b]));

  const rows = categories
    .filter((c) => c.type === "expense")
    .map((c) => {
      const b = budgetByCategory.get(c.id);
      const categorySpent = spent.get(c.id) ?? 0;
      const historyTotal = history.get(c.id) ?? 0;
      const typicalToDate =
        monthsOfHistory > 0 ? (historyToDate.get(c.id) ?? 0) / monthsOfHistory : 0;
      const typicalTotal = monthsOfHistory > 0 ? historyTotal / monthsOfHistory : 0;
      const forecast = forecastMonthEnd({
        spentToDate: categorySpent,
        elapsedDays,
        totalDays,
        pattern:
          monthsOfHistory > 0
            ? { toDate: typicalToDate, remainder: Math.max(0, typicalTotal - typicalToDate) }
            : null,
        smoothing: CATEGORY_SMOOTHING,
      });
      return {
        category: c,
        budgetId: b?.id ?? null,
        budget: b?.amount ?? null,
        spent: categorySpent,
        projected: forecast.projected,
        average: monthsOfHistory > 0 ? Math.round(typicalTotal) : null,
      };
    })
    .sort((a, b) => {
      if ((a.budget === null) !== (b.budget === null)) return a.budget === null ? 1 : -1;
      return b.spent - a.spent;
    });

  const budgeted = rows.filter((r) => r.budget !== null);
  return {
    rows,
    progress: { elapsedDays, totalDays },
    totals: {
      budget: budgeted.reduce((s, r) => s + (r.budget ?? 0), 0),
      spent: budgeted.reduce((s, r) => s + r.spent, 0),
      projected: budgeted.reduce((s, r) => s + r.projected, 0),
    },
  };
}

/* -------------------------------------------------------------------------- */
/*                                   Reports                                  */
/* -------------------------------------------------------------------------- */

export async function getYearReport({ userId, endMonth }: { userId: string; endMonth: string }) {
  const startMonth = addMonths(endMonth, -11);
  const [txs, categories] = await Promise.all([
    getTransactionsBetween(userId, monthRange(startMonth).start, monthRange(endMonth).end),
    getCategories(userId),
  ]);
  const months = monthsBetween(startMonth, endMonth);
  const categoryMap = toCategoryMap(categories);

  const totalsByCategory = new Map<string, number>();
  const grid = new Map<string, Map<string, number>>(months.map((m) => [m, new Map()]));
  const monthTotals = new Map(months.map((m) => [m, { income: 0, expenses: 0 }]));

  for (const t of txs) {
    const m = monthOf(t.date);
    const totals = monthTotals.get(m);
    if (!totals) continue;
    if (t.type === "income") {
      totals.income += t.amount;
      continue;
    }
    totals.expenses += t.amount;
    const key = t.categoryId ?? "uncategorized";
    totalsByCategory.set(key, (totalsByCategory.get(key) ?? 0) + t.amount);
    const row = grid.get(m)!;
    row.set(key, (row.get(key) ?? 0) + t.amount);
  }

  const topCategories = [...totalsByCategory.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id, total]) => {
      const ref = categoryMap.get(id);
      return {
        key: id,
        name: ref?.name ?? "Uncategorized",
        nameAr: ref?.nameAr ?? null,
        color: ref?.color ?? "#94a3b8",
        icon: ref?.icon ?? "circle-ellipsis",
        total,
        average: Math.round(total / months.length),
      };
    });

  const MAX_SERIES = 6;
  const shown = topCategories.slice(0, MAX_SERIES);
  const shownKeys = new Set(shown.map((c) => c.key));
  const hasOther = topCategories.length > MAX_SERIES;

  const stacked = months.map((m) => {
    const row = grid.get(m)!;
    const point: Record<string, number | string> = { month: m };
    let other = 0;
    for (const [key, amount] of row) {
      if (shownKeys.has(key)) point[key] = amount;
      else other += amount;
    }
    for (const c of shown) point[c.key] ??= 0;
    if (hasOther) point.other = other;
    return point;
  });

  const summary = months.map((m) => {
    const t = monthTotals.get(m)!;
    return {
      month: m,
      income: t.income,
      expenses: t.expenses,
      net: t.income - t.expenses,
      savingsRate: t.income > 0 ? (t.income - t.expenses) / t.income : null,
    };
  });

  const totals = summary.reduce(
    (acc, s) => ({ income: acc.income + s.income, expenses: acc.expenses + s.expenses }),
    { income: 0, expenses: 0 },
  );

  return {
    startMonth,
    endMonth,
    stacked,
    series: [
      ...shown,
      ...(hasOther
        ? [
            {
              key: "other",
              name: "Other categories",
              nameAr: null,
              color: "#94a3b8",
              icon: "circle-ellipsis",
              total: 0,
              average: 0,
            },
          ]
        : []),
    ],
    categories: topCategories,
    summary,
    totals: { ...totals, net: totals.income - totals.expenses },
  };
}
