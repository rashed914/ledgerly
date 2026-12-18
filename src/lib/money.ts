/**
 * Money is stored as integers in thousandths of the currency's main unit
 * ("minor units"). Three decimal places cover every common currency
 * exactly, including three-decimal currencies such as the Bahraini dinar
 * (1 BHD = 1000 fils), and integers avoid floating-point drift.
 */
export const MINOR_UNITS_PER_UNIT = 1000;

// Creating an Intl formatter is far slower than using one, and a page formats
// hundreds of amounts, so every formatter is built once and reused.
const formatterCache = new Map<string, Intl.NumberFormat>();
const fractionDigitsCache = new Map<string, number>();
const percentCache = new Map<string, Intl.NumberFormat>();

/** Number of decimal places a currency is written with (USD 2, BHD 3, JPY 0). */
export function currencyFractionDigits(currency: string): number {
  let digits = fractionDigitsCache.get(currency);
  if (digits === undefined) {
    digits = new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions()
      .maximumFractionDigits!;
    fractionDigitsCache.set(currency, digits);
  }
  return digits;
}

/** Smallest amount a user can enter for a currency, as an input `step`. */
export function currencyStep(currency: string): string {
  const digits = currencyFractionDigits(currency);
  return digits === 0 ? "1" : `0.${"0".repeat(digits - 1)}1`;
}

type MoneyOptions = {
  compact?: boolean;
  signed?: boolean;
  /** Round to the main unit, for estimates where decimals imply false precision. */
  whole?: boolean;
  /** App locale ("en" or "ar"). */
  locale?: string;
};

function intlTag(locale: string) {
  // Arabic keeps Western digits (see i18n/routing).
  return locale === "ar" ? "ar-u-nu-latn" : "en-US";
}

function getFormatter(currency: string, options: MoneyOptions) {
  const { compact = false, signed = false, whole = false, locale = "en" } = options;
  const key = `${currency}:${compact}:${signed}:${whole}:${locale}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    const digits = whole ? 0 : currencyFractionDigits(currency);
    formatter = new Intl.NumberFormat(intlTag(locale), {
      style: "currency",
      currency,
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? Math.min(digits, 1) : digits,
      minimumFractionDigits: compact ? 0 : digits,
      signDisplay: signed ? "exceptZero" : "auto",
    });
    formatterCache.set(key, formatter);
  }
  return formatter;
}

/** Formats an amount in minor units as a localized currency string. */
export function formatMoney(minor: number, currency = "USD", options: MoneyOptions = {}) {
  const text = getFormatter(currency, options).format(minor / MINOR_UNITS_PER_UNIT);
  // In right-to-left text a Latin symbol such as "US$" would render as "$US";
  // isolating it keeps its own reading order.
  return options.locale === "ar" ? text.replace(/[A-Z]+[^\s\d]*/g, "\u2066$&\u2069") : text;
}

/** Converts a user-entered decimal amount (e.g. "12.5") into minor units. */
export function toMinorUnits(amount: number | string): number {
  const value = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(value)) return Number.NaN;
  return Math.round(value * MINOR_UNITS_PER_UNIT);
}

/** Converts minor units into a decimal number suitable for form inputs. */
export function fromMinorUnits(minor: number): number {
  return minor / MINOR_UNITS_PER_UNIT;
}

export function formatPercent(ratio: number, fractionDigits = 0, locale = "en") {
  const key = `${locale}:${fractionDigits}`;
  let formatter = percentCache.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(intlTag(locale), {
      style: "percent",
      maximumFractionDigits: fractionDigits,
      minimumFractionDigits: fractionDigits,
    });
    percentCache.set(key, formatter);
  }
  return formatter.format(ratio);
}
