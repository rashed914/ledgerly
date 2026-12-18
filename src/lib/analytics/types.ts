export type CategoryRef = {
  id: string;
  name: string;
  nameAr?: string | null;
  color: string;
  icon: string;
};

/** Minimal transaction shape consumed by the analytics engine. */
export type AnalyticsTransaction = {
  id: string;
  type: "income" | "expense";
  amount: number; // minor units, always positive
  date: string; // YYYY-MM-DD
  categoryId: string | null;
  description: string;
};

export type InsightSeverity = "critical" | "warning" | "info" | "positive";

export type InsightKind =
  | "category-spike"
  | "category-drop"
  | "new-spending"
  | "total-spike"
  | "large-transaction"
  | "budget-exceeded"
  | "budget-at-risk"
  | "savings";

/** Names used when a transaction has no (or an unknown) category. */
export const UNCATEGORIZED_NAME = "Uncategorized";
export const UNKNOWN_CATEGORY_NAME = "Unknown category";

export type InsightMessage =
  | "budgetExceeded"
  | "budgetProjected"
  | "budgetAlmostUsed"
  | "totalSpike"
  | "totalDrop"
  | "newSpending"
  | "categorySpike"
  | "categoryDrop"
  | "largeTransaction"
  | "savingsHealthy"
  | "savingsNegative";

/**
 * Raw values behind an alert's text. Money is in minor units and ratios are
 * fractions (0.6 = 60%); the UI formats them for the current locale.
 */
export type InsightValues = {
  /** Category name as stored (default names are localized for display). */
  category?: string;
  /** The category's saved Arabic name, if any. */
  categoryAr?: string;
  description?: string;
  /** Whether the analysed month is still in progress. */
  inProgress?: boolean;
  /** Number of earlier months the comparison is based on. */
  months?: number;
  ratio?: number;
  multiple?: number;
  daysLeft?: number;
  spent?: number;
  usual?: number;
  budget?: number;
  projected?: number;
  over?: number;
  saved?: number;
  income?: number;
};

export type Insight = {
  id: string;
  kind: InsightKind;
  severity: InsightSeverity;
  message: InsightMessage;
  values: InsightValues;
  categoryId?: string | null;
  /** Relative change vs. baseline, e.g. 0.6 for +60%. */
  change?: number;
  amount?: number;
  baseline?: number;
};
