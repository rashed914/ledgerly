/**
 * Spending forecasts.
 *
 * The month-end projection is pattern-aware: it looks at how much the user
 * typically spends in the *rest* of the month (so rent paid on the 1st isn't
 * mistaken for a daily habit) and scales that by how this month is running
 * compared with the same days in previous months. Early in the month the
 * scaling is damped, so one expensive day can't explode the forecast.
 *
 * Without history it falls back to a simple pace extrapolation.
 */

export type SpendingPattern = {
  /** Average spend in previous months over the days already elapsed. */
  toDate: number;
  /** Average spend in previous months over the days still to come. */
  remainder: number;
};

export type MonthEndForecastInput = {
  /** Amount spent so far this month (cents). */
  spentToDate: number;
  /** Number of days elapsed in the month, including today (1-based). */
  elapsedDays: number;
  totalDays: number;
  /** Typical within-month spending, from recent complete months. */
  pattern?: SpendingPattern | null;
  /**
   * 0..1 — how much to blend the pattern toward an even spread across the
   * month. Useful for single categories, where purchase timing is noisy.
   */
  smoothing?: number;
};

/** Share of an observed run-rate deviation we carry into the remainder. */
const RUN_RATE_DAMPING = 0.5;

export type MonthEndForecast = {
  projected: number;
  low: number;
  high: number;
  /** Average daily spend assumed for the remaining days. */
  dailyRate: number;
  /** This month's spend relative to the same days historically (1 = typical). */
  runRate: number | null;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function forecastMonthEnd({
  spentToDate,
  elapsedDays,
  totalDays,
  pattern: rawPattern,
  smoothing = 0,
}: MonthEndForecastInput): MonthEndForecast {
  const remainingDays = Math.max(0, totalDays - elapsedDays);
  const pattern =
    rawPattern != null && rawPattern.toDate + rawPattern.remainder > 0
      ? smoothPattern(rawPattern, elapsedDays, totalDays, smoothing)
      : null;

  if (remainingDays === 0) {
    return {
      projected: spentToDate,
      low: spentToDate,
      high: spentToDate,
      dailyRate: 0,
      runRate: pattern && pattern.toDate > 0 ? spentToDate / pattern.toDate : null,
    };
  }

  let expectedRemainder: number;
  let runRate: number | null = null;

  if (pattern) {
    // Confidence in this month's deviation grows as the month progresses.
    const trust = elapsedDays / totalDays;
    if (pattern.toDate > 0) {
      runRate = spentToDate / pattern.toDate;
      const adjustment = 1 + (clamp(runRate, 0.5, 2) - 1) * trust * RUN_RATE_DAMPING;
      expectedRemainder = pattern.remainder * adjustment;
    } else {
      // Nothing usually spent by now: blend history with the current pace.
      const pace = elapsedDays > 0 ? spentToDate / elapsedDays : 0;
      expectedRemainder = (1 - trust) * pattern.remainder + trust * pace * remainingDays;
    }
  } else {
    const pace = elapsedDays > 0 ? spentToDate / elapsedDays : 0;
    expectedRemainder = pace * remainingDays;
  }

  const projected = Math.round(spentToDate + expectedRemainder);
  // Uncertainty shrinks as the month progresses (and is wider without history).
  const spread = (pattern ? 0.3 : 0.5) * (remainingDays / totalDays);
  const low = Math.max(spentToDate, Math.round(spentToDate + expectedRemainder * (1 - spread)));
  const high = Math.round(spentToDate + expectedRemainder * (1 + spread));

  return {
    projected,
    low,
    high,
    dailyRate: expectedRemainder / remainingDays,
    runRate,
  };
}

function smoothPattern(
  pattern: SpendingPattern,
  elapsedDays: number,
  totalDays: number,
  smoothing: number,
): SpendingPattern {
  const weight = clamp(smoothing, 0, 1);
  if (weight === 0) return pattern;
  const total = pattern.toDate + pattern.remainder;
  const evenToDate = (total * elapsedDays) / totalDays;
  return {
    toDate: (1 - weight) * pattern.toDate + weight * evenToDate,
    remainder: (1 - weight) * pattern.remainder + weight * (total - evenToDate),
  };
}

/**
 * Splits a cumulative "typical month" curve into the spend before and after
 * a given day.
 */
export function patternFromCumulative(
  cumulative: number[],
  elapsedDays: number,
): SpendingPattern | null {
  if (cumulative.length === 0) return null;
  const total = cumulative[cumulative.length - 1] ?? 0;
  const toDate =
    elapsedDays > 0 ? (cumulative[Math.min(elapsedDays, cumulative.length) - 1] ?? 0) : 0;
  return { toDate, remainder: Math.max(0, total - toDate) };
}

/**
 * Projects next month's total from a series of complete monthly totals
 * (oldest first). Blends a least-squares linear trend with a weighted moving
 * average, which is robust for short, noisy personal-finance histories.
 */
export function forecastNextMonth(monthlyTotals: number[]): number | null {
  const series = monthlyTotals.filter((v) => Number.isFinite(v));
  const n = series.length;
  if (n === 0) return null;
  if (n === 1) return Math.round(series[0]);

  const recent = series.slice(-3);
  const weights = recent.map((_, i) => i + 1);
  const wma =
    recent.reduce((sum, v, i) => sum + v * weights[i], 0) / weights.reduce((a, b) => a + b, 0);

  if (n < 3) return Math.round(wma);

  const xs = series.map((_, i) => i);
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = series.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (series[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const trend = meanY + slope * (n - meanX);

  return Math.max(0, Math.round(0.5 * trend + 0.5 * wma));
}

/**
 * Builds a cumulative daily series for a month, with a projected continuation
 * for the remaining days when the month is in progress.
 */
export function buildCumulativeSeries({
  dailyTotals,
  totalDays,
  elapsedDays,
  dailyRate,
  comparison,
}: {
  dailyTotals: number[]; // index 0 = day 1
  totalDays: number;
  elapsedDays: number;
  dailyRate: number;
  comparison?: number[]; // cumulative comparison series (e.g. typical month)
}) {
  const points: {
    day: number;
    actual: number | null;
    projected: number | null;
    typical: number | null;
  }[] = [];
  let running = 0;
  for (let day = 1; day <= totalDays; day++) {
    const isPast = day <= elapsedDays;
    if (isPast) running += dailyTotals[day - 1] ?? 0;
    const projectedValue =
      day >= elapsedDays && elapsedDays < totalDays
        ? running + dailyRate * (day - elapsedDays)
        : null;
    points.push({
      day,
      actual: isPast ? running : null,
      projected: projectedValue === null ? null : Math.round(projectedValue),
      typical: comparison ? (comparison[day - 1] ?? null) : null,
    });
  }
  return points;
}
