import { describe, expect, it } from "vitest";

import { currencyFractionDigits, currencyStep, formatMoney, toMinorUnits } from "./money";

describe("money", () => {
  it("converts decimals to minor units without float drift", () => {
    expect(toMinorUnits("19.99")).toBe(19_990);
    expect(toMinorUnits(0.1 + 0.2)).toBe(300);
    expect(toMinorUnits("1.125")).toBe(1_125);
    expect(Number.isNaN(toMinorUnits("abc"))).toBe(true);
  });

  it("formats currency", () => {
    expect(formatMoney(1_234_560)).toBe("$1,234.56");
    expect(formatMoney(-5_000)).toBe("-$5.00");
    expect(formatMoney(5_000, "USD", { signed: true })).toBe("+$5.00");
    expect(formatMoney(150_000_000, "USD", { compact: true })).toBe("$150K");
  });

  it("uses each currency's own number of decimals", () => {
    expect(formatMoney(12_345, "BHD")).toBe("BHD\u00a012.345");
    expect(formatMoney(1_250, "BHD")).toBe("BHD\u00a01.250");
    expect(formatMoney(1_500_000, "JPY")).toBe("¥1,500");
    expect(formatMoney(3_481_123, "BHD", { whole: true })).toBe("BHD\u00a03,481");
    expect(currencyFractionDigits("BHD")).toBe(3);
    expect(currencyStep("BHD")).toBe("0.001");
    expect(currencyStep("USD")).toBe("0.01");
    expect(currencyStep("JPY")).toBe("1");
  });
});
