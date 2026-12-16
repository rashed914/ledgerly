import { describe, expect, it } from "vitest";

import { formatMoney, toCents } from "./money";

describe("money", () => {
  it("converts decimals to cents without float drift", () => {
    expect(toCents("19.99")).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(Number.isNaN(toCents("abc"))).toBe(true);
  });

  it("formats currency", () => {
    expect(formatMoney(123456)).toBe("$1,234.56");
    expect(formatMoney(-500)).toBe("-$5.00");
    expect(formatMoney(500, "USD", { signed: true })).toBe("+$5.00");
    expect(formatMoney(150_000_00, "USD", { compact: true })).toBe("$150K");
  });
});
