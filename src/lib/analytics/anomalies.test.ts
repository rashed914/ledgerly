import { describe, expect, it } from "vitest";

import { buildInsights } from "./anomalies";
import type { AnalyticsTransaction, CategoryRef } from "./types";

const categories = new Map<string, CategoryRef>([
  ["food", { id: "food", name: "Food & Dining", color: "#f97316", icon: "utensils" }],
  ["rent", { id: "rent", name: "Housing", color: "#6366f1", icon: "home" }],
  ["fun", { id: "fun", name: "Entertainment", color: "#a855f7", icon: "clapperboard" }],
  ["travel", { id: "travel", name: "Travel", color: "#06b6d4", icon: "plane" }],
]);

let seq = 0;
function tx(
  date: string,
  amount: number,
  categoryId: string | null,
  type: "income" | "expense" = "expense",
  description = "Purchase",
): AnalyticsTransaction {
  return { id: `t${seq++}`, date, amount, categoryId, type, description };
}

/** Three months of steady history: rent 1500, food 400, fun 100. */
function history(): AnalyticsTransaction[] {
  const rows: AnalyticsTransaction[] = [];
  for (const m of ["2026-08", "2026-09", "2026-10"]) {
    rows.push(tx(`${m}-01`, 150_000, "rent"));
    rows.push(tx(`${m}-01`, 500_000, null, "income"));
    for (const d of ["05", "12", "19", "26"]) {
      rows.push(tx(`${m}-${d}`, 10_000, "food"));
    }
    rows.push(tx(`${m}-15`, 10_000, "fun"));
  }
  return rows;
}

const base = {
  month: "2026-11",
  today: "2026-11-30",
  categories,
  budgets: [],
};

describe("buildInsights", () => {
  it("flags a 60% increase in a category", () => {
    const current = [
      tx("2026-11-01", 150_000, "rent"),
      tx("2026-11-05", 16_000, "food"),
      tx("2026-11-12", 16_000, "food"),
      tx("2026-11-19", 16_000, "food"),
      tx("2026-11-26", 16_000, "food"),
      tx("2026-11-15", 10_000, "fun"),
    ];
    const insights = buildInsights({
      ...base,
      transactions: [...history(), ...current],
    });
    const spike = insights.find((i) => i.id === "category-spike:food");
    expect(spike).toBeDefined();
    expect(spike!.change).toBeCloseTo(0.6, 5);
    expect(spike!.severity).toBe("warning");
    expect(spike!.message).toBe("categorySpike");
    expect(spike!.values.category).toBe("Food & Dining");
    expect(spike!.values.ratio).toBeCloseTo(0.6, 5);
  });

  it("does not flag normal spending", () => {
    const current = [
      tx("2026-11-01", 150_000, "rent"),
      tx("2026-11-05", 10_000, "food"),
      tx("2026-11-12", 10_000, "food"),
      tx("2026-11-19", 10_000, "food"),
      tx("2026-11-26", 10_500, "food"),
      tx("2026-11-15", 10_000, "fun"),
    ];
    const insights = buildInsights({
      ...base,
      transactions: [...history(), ...current],
    });
    expect(insights.filter((i) => i.kind === "category-spike")).toHaveLength(0);
    expect(insights.find((i) => i.kind === "total-spike")).toBeUndefined();
  });

  it("compares the same window of days for a month in progress", () => {
    // By the 12th, history shows 2 food purchases (20,000) + rent.
    const current = [
      tx("2026-11-01", 150_000, "rent"),
      tx("2026-11-05", 10_000, "food"),
      tx("2026-11-10", 10_000, "food"),
    ];
    const insights = buildInsights({
      ...base,
      today: "2026-11-12",
      transactions: [...history(), ...current],
    });
    expect(insights.find((i) => i.id === "category-spike:food")).toBeUndefined();
    expect(insights.find((i) => i.kind === "total-spike")).toBeUndefined();
  });

  it("reports spending in a category the user doesn't usually use", () => {
    const current = [
      tx("2026-11-01", 150_000, "rent"),
      tx("2026-11-09", 80_000, "travel", "expense", "Flights"),
    ];
    const insights = buildInsights({
      ...base,
      transactions: [...history(), ...current],
    });
    expect(insights.find((i) => i.id === "new-spending:travel")).toBeDefined();
  });

  it("celebrates meaningful drops", () => {
    const current = [
      tx("2026-11-01", 150_000, "rent"),
      tx("2026-11-05", 5_000, "food"),
      tx("2026-11-15", 10_000, "fun"),
    ];
    const insights = buildInsights({
      ...base,
      transactions: [...history(), ...current],
    });
    const drop = insights.find((i) => i.id === "category-drop:food");
    expect(drop?.severity).toBe("positive");
  });

  it("ignores drops in one-off categories", () => {
    const current = [
      tx("2026-11-01", 150_000, "rent"),
      ...["05", "12", "19", "26"].map((d) => tx(`2026-11-${d}`, 10_000, "food")),
      tx("2026-11-15", 10_000, "fun"),
    ];
    const insights = buildInsights({
      ...base,
      transactions: [...history(), tx("2026-09-10", 90_000, "travel"), ...current],
    });
    expect(insights.find((i) => i.id === "category-drop:travel")).toBeUndefined();
  });

  it("raises a critical alert when a budget is exceeded", () => {
    const current = [
      tx("2026-11-01", 150_000, "rent"),
      tx("2026-11-05", 30_000, "food"),
      tx("2026-11-06", 30_000, "food"),
    ];
    const insights = buildInsights({
      ...base,
      today: "2026-11-10",
      budgets: [{ categoryId: "food", amount: 50_000 }],
      transactions: [...history(), ...current],
    });
    expect(insights[0].kind).toBe("budget-exceeded");
    expect(insights[0].severity).toBe("critical");
  });

  it("warns when a budget is on pace to be exceeded", () => {
    const current = [tx("2026-11-02", 15_000, "food"), tx("2026-11-08", 15_000, "food")];
    const insights = buildInsights({
      ...base,
      today: "2026-11-10",
      budgets: [{ categoryId: "food", amount: 45_000 }],
      transactions: [...history(), ...current],
    });
    const risk = insights.find((i) => i.id === "budget-at-risk:food");
    expect(risk?.severity).toBe("warning");
  });

  it("detects unusually large transactions", () => {
    const current = [
      tx("2026-11-01", 150_000, "rent"),
      tx("2026-11-20", 60_000, "food", "expense", "Anniversary dinner"),
    ];
    const insights = buildInsights({
      ...base,
      transactions: [...history(), ...current],
    });
    const large = insights.find((i) => i.kind === "large-transaction");
    expect(large?.message).toBe("largeTransaction");
    expect(large?.values.description).toBe("Anniversary dinner");
  });

  it("returns nothing for a month that has not started", () => {
    expect(
      buildInsights({ ...base, month: "2026-12", today: "2026-11-30", transactions: history() }),
    ).toEqual([]);
  });

  it("works without any history", () => {
    const insights = buildInsights({
      ...base,
      transactions: [tx("2026-11-01", 500_000, null, "income"), tx("2026-11-03", 100_000, "rent")],
    });
    expect(insights.map((i) => i.kind)).toEqual(["savings"]);
  });
});
