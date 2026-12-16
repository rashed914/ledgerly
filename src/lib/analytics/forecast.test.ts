import { describe, expect, it } from "vitest";

import {
  buildCumulativeSeries,
  forecastMonthEnd,
  forecastNextMonth,
  patternFromCumulative,
} from "./forecast";

describe("forecastMonthEnd", () => {
  it("extrapolates the current pace when there is no history", () => {
    const result = forecastMonthEnd({ spentToDate: 30_000, elapsedDays: 10, totalDays: 30 });
    expect(result.dailyRate).toBe(3_000);
    expect(result.projected).toBe(90_000);
    expect(result.runRate).toBeNull();
  });

  it("doesn't mistake a fixed bill on day 1 for a daily habit", () => {
    // Typically: rent 150,000 on day 1, then 2,000/day.
    // By day 10 a typical month has spent 168,000 and spends 40,000 more.
    const result = forecastMonthEnd({
      spentToDate: 168_000,
      elapsedDays: 10,
      totalDays: 30,
      pattern: { toDate: 168_000, remainder: 40_000 },
    });
    expect(result.projected).toBe(208_000);
    // Naive pace would have projected 504,000.
    expect(result.runRate).toBe(1);
  });

  it("scales the remainder when this month runs hot, damped early on", () => {
    const early = forecastMonthEnd({
      spentToDate: 40_000,
      elapsedDays: 3,
      totalDays: 30,
      pattern: { toDate: 20_000, remainder: 180_000 },
    });
    const late = forecastMonthEnd({
      spentToDate: 180_000,
      elapsedDays: 27,
      totalDays: 30,
      pattern: { toDate: 90_000, remainder: 20_000 },
    });
    // Early: a 2x run rate only lifts the remainder by 5%.
    expect(early.projected).toBe(40_000 + 189_000);
    // Late: much more of the deviation is carried forward.
    expect(late.projected).toBe(180_000 + 29_000);
  });

  it("smooths noisy per-category timing toward an even spread", () => {
    // Groceries: typically 217 by day 16 and 404 after it; 293 spent so far.
    const input = {
      spentToDate: 29_300,
      elapsedDays: 16,
      totalDays: 31,
      pattern: { toDate: 21_700, remainder: 40_400 },
    };
    const raw = forecastMonthEnd(input);
    const smoothed = forecastMonthEnd({ ...input, smoothing: 0.5 });
    expect(smoothed.projected).toBeLessThan(raw.projected);
    // Stays between pure pace (~56,700) and raw pattern projection.
    expect(smoothed.projected).toBeGreaterThan(56_700);
  });

  it("returns the actual total for a completed month", () => {
    const result = forecastMonthEnd({
      spentToDate: 123_456,
      elapsedDays: 31,
      totalDays: 31,
      pattern: { toDate: 100_000, remainder: 0 },
    });
    expect(result).toMatchObject({ projected: 123_456, low: 123_456, high: 123_456 });
  });

  it("keeps the range ordered around the projection", () => {
    const r = forecastMonthEnd({
      spentToDate: 50_000,
      elapsedDays: 12,
      totalDays: 30,
      pattern: { toDate: 45_000, remainder: 70_000 },
    });
    expect(r.low).toBeLessThanOrEqual(r.projected);
    expect(r.high).toBeGreaterThanOrEqual(r.projected);
    expect(r.low).toBeGreaterThanOrEqual(50_000);
  });

  it("uses history when the month has not started", () => {
    const r = forecastMonthEnd({
      spentToDate: 0,
      elapsedDays: 0,
      totalDays: 30,
      pattern: { toDate: 0, remainder: 30_000 },
    });
    expect(r.projected).toBe(30_000);
  });
});

describe("patternFromCumulative", () => {
  it("splits a typical month at the elapsed day", () => {
    expect(patternFromCumulative([100, 150, 200, 260], 2)).toEqual({ toDate: 150, remainder: 110 });
    expect(patternFromCumulative([], 2)).toBeNull();
  });
});

describe("forecastNextMonth", () => {
  it("handles empty and single-value series", () => {
    expect(forecastNextMonth([])).toBeNull();
    expect(forecastNextMonth([5_000])).toBe(5_000);
  });

  it("follows an upward trend", () => {
    const next = forecastNextMonth([100, 200, 300, 400, 500])!;
    expect(next).toBeGreaterThan(400);
    expect(next).toBeLessThanOrEqual(600);
  });

  it("is stable for a flat series", () => {
    expect(forecastNextMonth([1_000, 1_000, 1_000, 1_000])).toBe(1_000);
  });

  it("never forecasts negative spending", () => {
    expect(forecastNextMonth([900, 500, 100, 0])).toBeGreaterThanOrEqual(0);
  });
});

describe("buildCumulativeSeries", () => {
  it("accumulates actuals and projects the remainder", () => {
    const series = buildCumulativeSeries({
      dailyTotals: [100, 0, 200],
      totalDays: 5,
      elapsedDays: 3,
      dailyRate: 50,
    });
    expect(series.map((p) => p.actual)).toEqual([100, 100, 300, null, null]);
    expect(series.map((p) => p.projected)).toEqual([null, null, 300, 350, 400]);
  });
});
