/**
 * Calendar-date helpers. All dates are handled as `YYYY-MM-DD` strings and
 * months as `YYYY-MM` strings so they are independent of time zones.
 */

export type MonthKey = `${number}-${string}`;

const pad = (n: number) => String(n).padStart(2, "0");

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toMonthKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function isMonthKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export function parseMonthKey(month: string) {
  const [year, m] = month.split("-").map(Number);
  return { year, month: m };
}

export function daysInMonth(month: string): number {
  const { year, month: m } = parseMonthKey(month);
  return new Date(year, m, 0).getDate();
}

export function addMonths(month: string, delta: number): string {
  const { year, month: m } = parseMonthKey(month);
  const date = new Date(year, m - 1 + delta, 1);
  return toMonthKey(date);
}

export function monthRange(month: string): { start: string; end: string } {
  return {
    start: `${month}-01`,
    end: `${month}-${pad(daysInMonth(month))}`,
  };
}

/** Inclusive list of month keys from `from` to `to`. */
export function monthsBetween(from: string, to: string): string[] {
  const result: string[] = [];
  let cursor = from;
  while (cursor <= to) {
    result.push(cursor);
    cursor = addMonths(cursor, 1);
  }
  return result;
}

export function dayOfMonth(dateKey: string): number {
  return Number(dateKey.slice(8, 10));
}

export function monthOf(dateKey: string): string {
  return dateKey.slice(0, 7);
}

function intlTag(locale: string) {
  return locale === "ar" ? "ar-u-nu-latn" : "en-US";
}

// Built once per locale and style: creating date formatters is slow.
const dateFormatters = new Map<string, Intl.DateTimeFormat>();
function dateFormatter(locale: string, style: "monthLong" | "monthShort" | "monthOnly" | "day") {
  const key = `${locale}:${style}`;
  let formatter = dateFormatters.get(key);
  if (!formatter) {
    const options: Intl.DateTimeFormatOptions =
      style === "day"
        ? { month: "short", day: "numeric", year: "numeric" }
        : style === "monthOnly"
          ? { month: "short" }
          : { month: style === "monthLong" ? "long" : "short", year: "numeric" };
    formatter = new Intl.DateTimeFormat(intlTag(locale), options);
    dateFormatters.set(key, formatter);
  }
  return formatter;
}

export function formatMonth(
  month: string,
  style: "long" | "short" = "long",
  locale = "en",
): string {
  const { year, month: m } = parseMonthKey(month);
  return dateFormatter(locale, style === "long" ? "monthLong" : "monthShort").format(
    new Date(year, m - 1, 1),
  );
}

export function formatMonthShort(month: string, locale = "en"): string {
  const { year, month: m } = parseMonthKey(month);
  return dateFormatter(locale, "monthOnly").format(new Date(year, m - 1, 1));
}

export function formatDate(dateKey: string, locale = "en"): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return dateFormatter(locale, "day").format(new Date(y, m - 1, d));
}

/**
 * How far into `month` we are, as of `today`.
 * Past months are complete, future months have not started.
 */
export function monthProgress(month: string, today: string) {
  const total = daysInMonth(month);
  const current = monthOf(today);
  if (month < current) return { elapsedDays: total, totalDays: total };
  if (month > current) return { elapsedDays: 0, totalDays: total };
  return { elapsedDays: dayOfMonth(today), totalDays: total };
}
