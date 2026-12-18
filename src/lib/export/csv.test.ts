import { describe, expect, it } from "vitest";

import { csvText, transactionsToCsv } from "./csv";

describe("csv export", () => {
  it("keeps negative amounts numeric", () => {
    const csv = transactionsToCsv([
      {
        date: "2026-12-01",
        type: "expense",
        description: "Rent",
        category: "Housing",
        amount: 1_650_000,
        notes: null,
      },
      {
        date: "2026-12-01",
        type: "income",
        description: "Salary",
        category: null,
        amount: 5_200_000,
        notes: null,
      },
    ]);
    const lines = csv.replace("﻿", "").split("\r\n");
    expect(lines[1]).toBe("2026-12-01,expense,Rent,Housing,-1650.00,");
    expect(lines[2]).toBe("2026-12-01,income,Salary,Uncategorized,5200.00,");
  });

  it("writes amounts with the currency's decimals", () => {
    const csv = transactionsToCsv(
      [
        {
          date: "2026-12-02",
          type: "expense",
          description: "Fuel",
          category: "Transport",
          amount: 12_345,
          notes: null,
        },
      ],
      "BHD",
    );
    expect(csv.split("\r\n")[1]).toBe("2026-12-02,expense,Fuel,Transport,-12.345,");
  });

  it("neutralises formula injection and quotes special characters", () => {
    expect(csvText("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvText('Dinner, "fancy"')).toBe('"Dinner, ""fancy"""');
  });
});
