import { addMonths, dayOfMonth, daysInMonth, monthOf, monthProgress } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";

import { forecastMonthEnd } from "./forecast";
import type { AnalyticsTransaction, CategoryRef, Insight, InsightSeverity } from "./types";

export type InsightsInput = {
  /** Month being analysed (`YYYY-MM`). */
  month: string;
  /** Today's date (`YYYY-MM-DD`). */
  today: string;
  /** Transactions for `month` and at least `lookbackMonths` before it. */
  transactions: AnalyticsTransaction[];
  categories: Map<string, CategoryRef>;
  budgets: { categoryId: string; amount: number }[];
  currency: string;
  lookbackMonths?: number;
};

export const THRESHOLDS = {
  /** Relative increase that triggers a spike alert. */
  spike: 0.25,
  /** Relative increase that escalates a spike to a warning. */
  strongSpike: 0.5,
  /** Relative decrease that is worth celebrating. */
  drop: -0.3,
  /** Total spending increase that triggers an alert. */
  totalSpike: 0.2,
  totalDrop: -0.15,
  /** Share of typical spending a difference must reach to be material. */
  materiality: 0.03,
  /** A transaction this many times the category median is unusual. */
  largeTransactionMultiple: 3,
  budgetWarningRatio: 0.9,
  healthySavingsRate: 0.2,
} as const;

/** Purchase timing within a single category is noisy; see forecastMonthEnd. */
export const CATEGORY_SMOOTHING = 0.5;

const SEVERITY_ORDER: Record<InsightSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
  positive: 3,
};

type Totals = { total: number; byCategory: Map<string, number> };

function emptyTotals(): Totals {
  return { total: 0, byCategory: new Map() };
}

function addTo(totals: Totals, key: string, amount: number) {
  totals.total += amount;
  totals.byCategory.set(key, (totals.byCategory.get(key) ?? 0) + amount);
}

const UNCATEGORIZED = "__uncategorized__";

function median(values: number[]) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Compares the analysed month against the user's recent history and
 * produces human-readable alerts ("You spent 60% more on Food this month").
 *
 * For a month in progress, comparisons use the same window of days in
 * previous months (e.g. the 1st–14th), so mid-month alerts are fair.
 */
export function buildInsights({
  month,
  today,
  transactions,
  categories,
  budgets,
  currency,
  lookbackMonths = 3,
}: InsightsInput): Insight[] {
  const insights: Insight[] = [];
  const money = (cents: number) => formatMoney(cents, currency);
  const nameOf = (id: string) =>
    id === UNCATEGORIZED ? "Uncategorized" : (categories.get(id)?.name ?? "Unknown category");

  const { elapsedDays, totalDays } = monthProgress(month, today);
  if (elapsedDays === 0) return [];
  const inProgress = elapsedDays < totalDays;
  const periodLabel = inProgress ? "so far this month" : "this month";

  const priorMonths = Array.from({ length: lookbackMonths }, (_, i) => addMonths(month, -(i + 1)));

  const current = emptyTotals();
  let currentIncome = 0;
  const prior = new Map(priorMonths.map((m) => [m, emptyTotals()]));
  const priorHasData = new Set<string>();
  const historyByCategory = new Map<string, number[]>();
  const activeMonthsByCategory = new Map<string, Set<string>>();
  const currentExpenses: AnalyticsTransaction[] = [];

  for (const tx of transactions) {
    const txMonth = monthOf(tx.date);
    const key = tx.categoryId ?? UNCATEGORIZED;

    if (txMonth === month) {
      if (tx.type === "income") {
        if (dayOfMonth(tx.date) <= elapsedDays) currentIncome += tx.amount;
        continue;
      }
      if (dayOfMonth(tx.date) <= elapsedDays) {
        addTo(current, key, tx.amount);
        currentExpenses.push(tx);
      }
      continue;
    }

    const bucket = prior.get(txMonth);
    if (!bucket) continue;
    priorHasData.add(txMonth);
    if (tx.type !== "expense") continue;

    const list = historyByCategory.get(key) ?? [];
    list.push(tx.amount);
    historyByCategory.set(key, list);
    const active = activeMonthsByCategory.get(key) ?? new Set<string>();
    active.add(txMonth);
    activeMonthsByCategory.set(key, active);

    const window = inProgress ? Math.min(elapsedDays, daysInMonth(txMonth)) : daysInMonth(txMonth);
    if (dayOfMonth(tx.date) <= window) addTo(bucket, key, tx.amount);
  }

  const historyMonths = priorMonths.filter((m) => priorHasData.has(m));
  const months = historyMonths.length;

  // Average spend per category over the same window of days, and over
  // whole months, in the months that have data.
  const baseline = new Map<string, number>();
  const fullMonthAverage = new Map<string, number>();
  let baselineTotal = 0;
  for (const m of historyMonths) {
    const bucket = prior.get(m)!;
    baselineTotal += bucket.total / months;
    for (const [key, amount] of bucket.byCategory) {
      baseline.set(key, (baseline.get(key) ?? 0) + amount / months);
    }
  }
  if (months > 0) {
    for (const [key, amounts] of historyByCategory) {
      fullMonthAverage.set(key, amounts.reduce((a, v) => a + v, 0) / months);
    }
  }

  /* ------------------------------ Budgets ------------------------------ */
  for (const b of budgets) {
    if (b.amount <= 0) continue;
    const spent = current.byCategory.get(b.categoryId) ?? 0;
    const name = nameOf(b.categoryId);
    if (spent > b.amount) {
      insights.push({
        id: `budget-exceeded:${b.categoryId}`,
        kind: "budget-exceeded",
        severity: "critical",
        title: `${name} budget exceeded`,
        message: `You've spent ${money(spent)} of your ${money(b.amount)} ${name} budget — ${money(spent - b.amount)} over.`,
        categoryId: b.categoryId,
        amount: spent,
        baseline: b.amount,
        change: spent / b.amount - 1,
      });
      continue;
    }
    if (!inProgress) continue;

    const toDate = baseline.get(b.categoryId) ?? 0;
    const { projected } = forecastMonthEnd({
      spentToDate: spent,
      elapsedDays,
      totalDays,
      pattern:
        months > 0
          ? {
              toDate,
              remainder: Math.max(0, (fullMonthAverage.get(b.categoryId) ?? 0) - toDate),
            }
          : null,
      smoothing: CATEGORY_SMOOTHING,
    });

    if (projected > b.amount) {
      insights.push({
        id: `budget-at-risk:${b.categoryId}`,
        kind: "budget-at-risk",
        severity: "warning",
        title: `${name} budget at risk`,
        message: `At your current pace you're heading for about ${money(projected)} on ${name} — ${money(projected - b.amount)} over your ${money(b.amount)} budget.`,
        categoryId: b.categoryId,
        amount: projected,
        baseline: b.amount,
        change: projected / b.amount - 1,
      });
    } else if (spent >= b.amount * THRESHOLDS.budgetWarningRatio) {
      insights.push({
        id: `budget-at-risk:${b.categoryId}`,
        kind: "budget-at-risk",
        severity: "warning",
        title: `${name} budget almost used`,
        message: `You've used ${formatPercent(spent / b.amount)} of your ${name} budget with ${totalDays - elapsedDays} days to go.`,
        categoryId: b.categoryId,
        amount: spent,
        baseline: b.amount,
      });
    }
  }

  /* --------------------------- Comparisons ---------------------------- */
  if (months > 0) {
    const material = Math.max(baselineTotal * THRESHOLDS.materiality, 100);
    const comparison = inProgress
      ? `by this point in the month on average`
      : `on average over the previous ${months === 1 ? "month" : `${months} months`}`;

    // Total spending
    if (baselineTotal > 0) {
      const change = current.total / baselineTotal - 1;
      if (change >= THRESHOLDS.totalSpike) {
        insights.push({
          id: "total-spike",
          kind: "total-spike",
          severity: "warning",
          title: "Overall spending is up",
          message: `You've spent ${formatPercent(change)} more ${periodLabel} than usual — ${money(current.total)} vs. ${money(Math.round(baselineTotal))} ${comparison}.`,
          change,
          amount: current.total,
          baseline: Math.round(baselineTotal),
        });
      } else if (change <= THRESHOLDS.totalDrop) {
        insights.push({
          id: "total-drop",
          kind: "category-drop",
          severity: "positive",
          title: "Spending is down",
          message: `Nice work — you've spent ${formatPercent(Math.abs(change))} less ${periodLabel} than usual (${money(current.total)} vs. ${money(Math.round(baselineTotal))}).`,
          change,
          amount: current.total,
          baseline: Math.round(baselineTotal),
        });
      }
    }

    const keys = new Set([...current.byCategory.keys(), ...baseline.keys()]);
    for (const key of keys) {
      const spent = current.byCategory.get(key) ?? 0;
      const avg = baseline.get(key) ?? 0;
      const diff = spent - avg;
      const name = nameOf(key);
      const categoryId = key === UNCATEGORIZED ? null : key;

      if (avg <= 0) {
        if (spent >= material * 2) {
          insights.push({
            id: `new-spending:${key}`,
            kind: "new-spending",
            severity: "info",
            title: `New spending on ${name}`,
            message: `You've spent ${money(spent)} on ${name} ${periodLabel}, which you don't usually spend on.`,
            categoryId,
            amount: spent,
            baseline: 0,
          });
        }
        continue;
      }

      if (Math.abs(diff) < material) continue;
      const change = spent / avg - 1;

      if (change >= THRESHOLDS.spike) {
        insights.push({
          id: `category-spike:${key}`,
          kind: "category-spike",
          severity: change >= THRESHOLDS.strongSpike ? "warning" : "info",
          title: `${name} spending up ${formatPercent(change)}`,
          message: `You spent ${formatPercent(change)} more on ${name} ${periodLabel} — ${money(spent)} vs. ${money(Math.round(avg))} ${comparison}.`,
          categoryId,
          change,
          amount: spent,
          baseline: Math.round(avg),
        });
      } else if (
        change <= THRESHOLDS.drop &&
        // Only celebrate drops in regular spending, not one-off purchases.
        (activeMonthsByCategory.get(key)?.size ?? 0) >= Math.min(2, months)
      ) {
        insights.push({
          id: `category-drop:${key}`,
          kind: "category-drop",
          severity: "positive",
          title: `${name} spending down ${formatPercent(Math.abs(change))}`,
          message: `You spent ${money(Math.round(avg - spent))} less on ${name} ${periodLabel} than usual.`,
          categoryId,
          change,
          amount: spent,
          baseline: Math.round(avg),
        });
      }
    }

    /* ------------------------ Large transactions ----------------------- */
    const large = currentExpenses
      .map((tx) => {
        const history = historyByCategory.get(tx.categoryId ?? UNCATEGORIZED);
        if (!history || history.length < 4) return null;
        const typical = median(history);
        if (typical <= 0) return null;
        const multiple = tx.amount / typical;
        if (multiple < THRESHOLDS.largeTransactionMultiple || tx.amount < material * 2) {
          return null;
        }
        return { tx, multiple, typical };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.multiple - a.multiple)
      .slice(0, 2);

    for (const { tx, multiple, typical } of large) {
      const name = nameOf(tx.categoryId ?? UNCATEGORIZED);
      insights.push({
        id: `large-transaction:${tx.id}`,
        kind: "large-transaction",
        severity: "info",
        title: "Unusually large transaction",
        message: `"${tx.description}" (${money(tx.amount)}) is ${multiple.toFixed(1)}× your typical ${name} purchase of ${money(Math.round(typical))}.`,
        categoryId: tx.categoryId,
        amount: tx.amount,
        baseline: Math.round(typical),
        change: multiple - 1,
      });
    }
  }

  /* ------------------------------ Savings ------------------------------ */
  if (currentIncome > 0) {
    const rate = (currentIncome - current.total) / currentIncome;
    if (rate >= THRESHOLDS.healthySavingsRate) {
      insights.push({
        id: "savings",
        kind: "savings",
        severity: "positive",
        title: `Saving ${formatPercent(rate)} of income`,
        message: `You've kept ${money(currentIncome - current.total)} of the ${money(currentIncome)} you earned ${periodLabel}. Keep it up!`,
        change: rate,
      });
    } else if (rate < 0) {
      insights.push({
        id: "savings",
        kind: "savings",
        severity: "warning",
        title: "Spending more than you earn",
        message: `Expenses ${periodLabel} exceed income by ${money(current.total - currentIncome)}.`,
        change: rate,
      });
    }
  }

  // Avoid duplicate budget/spike noise for the same category: keep the
  // budget alert and drop an "info" spike for the same category.
  const budgetCategories = new Set(
    insights.filter((i) => i.kind.startsWith("budget")).map((i) => i.categoryId),
  );
  const deduped = insights.filter(
    (i) =>
      !(
        i.kind === "category-spike" &&
        i.severity === "info" &&
        budgetCategories.has(i.categoryId ?? null)
      ),
  );

  return deduped.sort(
    (a, b) =>
      SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
      Math.abs(b.change ?? 0) - Math.abs(a.change ?? 0),
  );
}
