import { describe, expect, it } from "vitest";

import {
  buildRows,
  canImport,
  detectDateOrder,
  guessColumns,
  needsTypeRule,
  parseAmount,
  parseDate,
  parseType,
} from "./parse";

describe("guessColumns", () => {
  it("recognises the app's own export", () => {
    const m = guessColumns(["Date", "Type", "Description", "Category", "Amount", "Notes"]);
    expect(m).toMatchObject({ date: 0, type: 1, description: 2, category: 3, amount: 4, notes: 5 });
    expect(canImport(m)).toBe(true);
    expect(needsTypeRule(m)).toBe(false);
  });

  it("recognises bank statements and Arabic headers", () => {
    const bank = guessColumns([
      "Posting Date",
      "Value Date",
      "Narration",
      "Debit",
      "Credit",
      "Balance",
    ]);
    expect(bank).toMatchObject({ date: 0, description: 2, debit: 3, credit: 4, amount: -1 });
    const arabic = guessColumns(["التاريخ", "الوصف", "المبلغ", "الفئة"]);
    expect(arabic).toMatchObject({ date: 0, description: 1, amount: 2, category: 3 });
    expect(needsTypeRule(arabic)).toBe(true);
  });
});

describe("parseAmount", () => {
  it.each([
    ["1,234.50", 1234.5],
    ["-12", -12],
    ["(12.00)", -12],
    ["BHD 12.500", 12.5],
    ["12.500 د.ب.", 12.5],
    ["$-4.20", -4.2],
    ["١٢٫٥", 12.5],
    ["1.234,50", 1234.5],
    ["12,5", 12.5],
    ["25.00 DR", -25],
  ])("reads %s", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it("passes numbers through and rejects text", () => {
    expect(parseAmount(42.5)).toBe(42.5);
    expect(parseAmount("n/a")).toBeNull();
    expect(parseAmount("")).toBeNull();
  });
});

describe("parseDate", () => {
  it("reads common formats", () => {
    expect(parseDate("2026-12-16")).toBe("2026-12-16");
    expect(parseDate("2026/12/16 10:30")).toBe("2026-12-16");
    expect(parseDate("16/12/2026")).toBe("2026-12-16");
    expect(parseDate("12/16/2026", "mdy")).toBe("2026-12-16");
    expect(parseDate("16-Dec-26")).toBe("2026-12-16");
    expect(parseDate("Dec 16, 2026")).toBe("2026-12-16");
    expect(parseDate("١٦/١٢/٢٠٢٦")).toBe("2026-12-16");
    expect(parseDate(new Date(Date.UTC(2026, 11, 16)))).toBe("2026-12-16");
    expect(parseDate(46372)).toBe("2026-12-16"); // Excel serial date
  });

  it("rejects impossible dates", () => {
    expect(parseDate("31/02/2026")).toBeNull();
    expect(parseDate("hello")).toBeNull();
  });

  it("detects day-first or month-first columns", () => {
    expect(detectDateOrder(["03/04/2026", "16/04/2026"])).toBe("dmy");
    expect(detectDateOrder(["04/16/2026"])).toBe("mdy");
    expect(detectDateOrder(["03/04/2026", "2026-01-01"])).toBe("ambiguous");
  });
});

describe("parseType", () => {
  it("reads English and Arabic words", () => {
    expect(parseType("Income")).toBe("income");
    expect(parseType("مصروف")).toBe("expense");
    expect(parseType("transfer")).toBeNull();
  });
});

describe("buildRows", () => {
  it("turns rows into transactions and reports bad lines", () => {
    const mapping = guessColumns(["Date", "Description", "Amount", "Category"]);
    const { rows, errors } = buildRows(
      [
        ["2026-12-01", "Salary", "1200", "Salary"],
        ["2026-12-02", "Groceries", "-35.75", "Groceries"],
        ["not a date", "Coffee", "-4", ""],
        ["2026-12-03", "Nothing", "0", ""],
        ["", "", "", ""],
      ],
      mapping,
    );
    expect(rows).toEqual([
      {
        date: "2026-12-01",
        type: "income",
        amount: 1200,
        description: "Salary",
        category: "Salary",
      },
      {
        date: "2026-12-02",
        type: "expense",
        amount: 35.75,
        description: "Groceries",
        category: "Groceries",
      },
    ]);
    expect(errors).toEqual([
      { line: 4, reason: "date" },
      { line: 5, reason: "amount" },
    ]);
  });

  it("uses debit and credit columns", () => {
    const mapping = guessColumns(["Date", "Details", "Debit", "Credit"]);
    const { rows } = buildRows(
      [
        ["01/12/2026", "Card payment", "12.500", ""],
        ["02/12/2026", "Transfer in", "", "100"],
      ],
      mapping,
    );
    expect(rows.map((r) => [r.type, r.amount])).toEqual([
      ["expense", 12.5],
      ["income", 100],
    ]);
  });

  it("can treat every row as an expense", () => {
    const mapping = guessColumns(["Date", "Description", "Amount"]);
    const { rows } = buildRows([["2026-12-01", "Lunch", "8"]], mapping, { typeRule: "expense" });
    expect(rows[0]?.type).toBe("expense");
  });
});
