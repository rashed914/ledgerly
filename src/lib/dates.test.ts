import { describe, expect, it } from "vitest";

import {
  addMonths,
  daysInMonth,
  isDateKey,
  isMonthKey,
  monthProgress,
  monthRange,
  monthsBetween,
} from "./dates";

describe("dates", () => {
  it("validates keys", () => {
    expect(isMonthKey("2026-12")).toBe(true);
    expect(isMonthKey("2026-13")).toBe(false);
    expect(isDateKey("2026-02-29")).toBe(false);
    expect(isDateKey("2028-02-29")).toBe(true);
  });

  it("does month arithmetic across years", () => {
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(monthsBetween("2026-11", "2027-02")).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
      "2027-02",
    ]);
  });

  it("knows month lengths and ranges", () => {
    expect(daysInMonth("2026-02")).toBe(28);
    expect(monthRange("2026-04")).toEqual({ start: "2026-04-01", end: "2026-04-30" });
  });

  it("computes month progress", () => {
    expect(monthProgress("2026-12", "2026-12-16")).toEqual({ elapsedDays: 16, totalDays: 31 });
    expect(monthProgress("2026-11", "2026-12-16")).toEqual({ elapsedDays: 30, totalDays: 30 });
    expect(monthProgress("2027-01", "2026-12-16")).toEqual({ elapsedDays: 0, totalDays: 31 });
  });
});
