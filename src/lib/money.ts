/**
 * Money is stored as integers in thousandths of the currency's main unit
 * ("minor units"). Three decimal places cover every common currency
 * exactly, including three-decimal currencies such as the Bahraini dinar
 * (1 BHD = 1000 fils), and integers avoid floating-point drift.
 */
export const MINOR_UNITS_PER_UNIT = 1000;

const formatterCache = new Map<string, Intl.NumberFormat>();

/** Number of decimal places a currency is written with (USD 2, BHD 3, JPY 0). */
export function currencyFractionDigits(currency: string): number {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions()
    .maximumFractionDigits!;
}

/** Smallest amount a user can enter for a currency, as an input `step`. */
export function currencyStep(currency: string): string {
  const digits = currencyFractionDigits(currency);
  return digits === 0 ? "1" : `0.${"0".repeat(digits - 1)}1`;
}

function getFormatter(currency: string, compact: boolean, whole: boolean) {
  const key = `${currency}:${compact}:${whole}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    const digits = whole ? 0 : currencyFractionDigits(currency);
    formatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? Math.min(digits, 1) : digits,
      minimumFractionDigits: compact ? 0 : digits,
    });
    formatterCache.set(key, formatter);
  }
  return formatter;
}

/**
 * Formats an amount in minor units as a localized currency string.
 * `whole` rounds to the main unit, for estimates where decimals would imply
 * false precision.
 */
export function formatMoney(
  minor: number,
  currency = "USD",
  options: { compact?: boolean; signed?: boolean; whole?: boolean } = {},
) {
  const value = getFormatter(currency, options.compact ?? false, options.whole ?? false).format(
    Math.abs(minor) / MINOR_UNITS_PER_UNIT,
  );
  if (minor < 0) return `-${value}`;
  if (options.signed && minor > 0) return `+${value}`;
  return value;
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

export function formatPercent(ratio: number, fractionDigits = 0) {
  return `${(ratio * 100).toFixed(fractionDigits)}%`;
}
