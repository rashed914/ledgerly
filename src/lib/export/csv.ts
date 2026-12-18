import { currencyFractionDigits, MINOR_UNITS_PER_UNIT } from "@/lib/money";

/** Quotes a CSV field when it contains separators, quotes or newlines. */
export function csvField(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Escapes user-entered text. Values starting with a formula trigger are
 * prefixed with an apostrophe so spreadsheets don't execute them.
 */
export function csvText(value: string | null | undefined): string {
  if (value === null || value === undefined) return "";
  return csvField(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value);
}

export type ExportRow = {
  date: string;
  type: "income" | "expense";
  description: string;
  category: string | null;
  amount: number; // minor units (see lib/money)
  notes: string | null;
};

export function transactionsToCsv(rows: ExportRow[], currency = "USD"): string {
  const digits = currencyFractionDigits(currency);
  const header = ["Date", "Type", "Description", "Category", "Amount", "Notes"];
  const lines = rows.map((r) =>
    [
      csvField(r.date),
      csvField(r.type),
      csvText(r.description),
      csvText(r.category ?? "Uncategorized"),
      csvField(
        (((r.type === "income" ? 1 : -1) * r.amount) / MINOR_UNITS_PER_UNIT).toFixed(digits),
      ),
      csvText(r.notes),
    ].join(","),
  );
  // BOM so Excel detects UTF-8.
  return "﻿" + [header.join(","), ...lines].join("\r\n");
}
