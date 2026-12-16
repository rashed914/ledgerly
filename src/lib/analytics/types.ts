export type CategoryRef = {
  id: string;
  name: string;
  color: string;
  icon: string;
};

/** Minimal transaction shape consumed by the analytics engine. */
export type AnalyticsTransaction = {
  id: string;
  type: "income" | "expense";
  amount: number; // cents, always positive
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

export type Insight = {
  id: string;
  kind: InsightKind;
  severity: InsightSeverity;
  title: string;
  message: string;
  categoryId?: string | null;
  /** Relative change vs. baseline, e.g. 0.6 for +60%. */
  change?: number;
  amount?: number;
  baseline?: number;
};
