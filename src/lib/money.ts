const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter(currency: string, compact: boolean) {
  const key = `${currency}:${compact}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? 1 : 2,
      minimumFractionDigits: compact ? 0 : 2,
    });
    formatterCache.set(key, formatter);
  }
  return formatter;
}

/** Formats an amount in minor units (cents) as a localized currency string. */
export function formatMoney(
  cents: number,
  currency = "USD",
  options: { compact?: boolean; signed?: boolean } = {},
) {
  const value = getFormatter(currency, options.compact ?? false).format(Math.abs(cents) / 100);
  if (cents < 0) return `-${value}`;
  if (options.signed && cents > 0) return `+${value}`;
  return value;
}

/** Converts a user-entered decimal amount (e.g. "12.5") into cents. */
export function toCents(amount: number | string): number {
  const value = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(value)) return Number.NaN;
  return Math.round(value * 100);
}

/** Converts cents into a decimal number suitable for form inputs. */
export function fromCents(cents: number): number {
  return cents / 100;
}

export function formatPercent(ratio: number, fractionDigits = 0) {
  return `${(ratio * 100).toFixed(fractionDigits)}%`;
}
