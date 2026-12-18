/**
 * Turns a spreadsheet (CSV or Excel, already read into rows of cells) into
 * transactions. Pure functions: no I/O, so it runs in the browser and in tests.
 */

export type Cell = string | number | boolean | Date | null | undefined;

export const IMPORT_FIELDS = [
  "date",
  "description",
  "amount",
  "debit",
  "credit",
  "type",
  "category",
  "notes",
] as const;
export type ImportField = (typeof IMPORT_FIELDS)[number];

/** Column index for each field, or -1 when the file has no such column. */
export type ColumnMapping = Record<ImportField, number>;

export type DateOrder = "dmy" | "mdy";
/** How to read amounts when the file has no type or debit/credit columns. */
export type TypeRule = "sign" | "expense" | "income";

export type ImportRow = {
  date: string;
  type: "income" | "expense";
  amount: number;
  description: string;
  category?: string;
  notes?: string;
};

export type RowError = {
  /** Line number in the file, counting the header as line 1. */
  line: number;
  reason: "date" | "amount" | "description";
};

export const MAX_IMPORT_ROWS = 2000;

/* --------------------------------- Columns -------------------------------- */

const HEADER_WORDS: Record<ImportField, string[]> = {
  date: [
    "date",
    "day",
    "posted",
    "posting date",
    "transaction date",
    "value date",
    "تاريخ",
    "التاريخ",
  ],
  description: [
    "description",
    "details",
    "detail",
    "narration",
    "narrative",
    "memo",
    "payee",
    "merchant",
    "name",
    "title",
    "particulars",
    "الوصف",
    "البيان",
    "التفاصيل",
    "الاسم",
  ],
  amount: ["amount", "value", "sum", "total", "price", "cost", "المبلغ", "القيمة"],
  debit: [
    "debit",
    "withdrawal",
    "withdrawals",
    "paid out",
    "money out",
    "out",
    "مدين",
    "سحب",
    "مسحوبات",
  ],
  credit: ["credit", "deposit", "deposits", "paid in", "money in", "in", "دائن", "إيداع", "ايداع"],
  type: ["type", "kind", "direction", "النوع"],
  category: ["category", "group", "class", "الفئة", "التصنيف"],
  notes: ["notes", "note", "comment", "comments", "remarks", "reference", "ملاحظات", "ملاحظة"],
};

function headerKey(value: Cell) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[_\-.:()]+/g, " ")
    .replace(/\s+/g, " ");
}

/** Matches header titles to fields; exact words win over partial matches. */
export function guessColumns(headers: Cell[]): ColumnMapping {
  const keys = headers.map(headerKey);
  const mapping = Object.fromEntries(IMPORT_FIELDS.map((f) => [f, -1])) as ColumnMapping;
  const used = new Set<number>();
  for (const exact of [true, false]) {
    for (const field of IMPORT_FIELDS) {
      if (mapping[field] !== -1) continue;
      const index = keys.findIndex(
        (key, i) =>
          !used.has(i) &&
          key !== "" &&
          // "Value date" is a date, not an amount
          (field === "date" || !/date|تاريخ/.test(key)) &&
          HEADER_WORDS[field].some((word) =>
            exact ? key === word : word.length > 3 && key.includes(word),
          ),
      );
      if (index !== -1) {
        mapping[field] = index;
        used.add(index);
      }
    }
  }
  return mapping;
}

/* --------------------------------- Values --------------------------------- */

/** Converts Arabic-Indic digits (٠١٢ and ۰۱۲) to 0-9. */
function westernDigits(value: string) {
  return value.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => {
    const code = d.charCodeAt(0);
    return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660));
  });
}

/** Reads "1,234.50", "-12", "(12.00)", "BHD 12.500", "١٢٫٥" and spreadsheet numbers. */
export function parseAmount(cell: Cell): number | null {
  if (typeof cell === "number") return Number.isFinite(cell) ? cell : null;
  if (typeof cell !== "string") return null;
  const raw = westernDigits(cell.trim())
    .replace(/[\u2212\u2013]/g, "-") // minus sign, en dash
    .replace(/٫/g, ".")
    .replace(/٬/g, ",");
  // Keep only digits, separators, minus and brackets; drops symbols like "BHD" or "$".
  const compact = raw.replace(/[^\d.,()-]/g, "");
  // Dots and commas outside the number belong to symbols such as "د.ب."
  let digits = compact.replace(/[^\d.,]/g, "").replace(/^[.,]+|[.,]+$/g, "");
  if (!/\d/.test(digits)) return null;
  const negative =
    /^\(.*\)$/.test(compact) ||
    compact.startsWith("-") ||
    compact.endsWith("-") ||
    /\bdr\.?$/i.test(raw);
  // "1.234,50" (comma decimal) vs "1,234.50" (comma thousands)
  const lastComma = digits.lastIndexOf(",");
  const lastDot = digits.lastIndexOf(".");
  if (lastComma > lastDot && digits.length - lastComma - 1 !== 3) {
    digits = digits.replace(/\./g, "").replace(",", ".");
  } else {
    digits = digits.replace(/,/g, "");
  }
  const value = Number(digits);
  if (!Number.isFinite(value)) return null;
  return negative ? -value : value;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function dateKey(year: number, month: number, day: number): string | null {
  if (year < 100) year += 2000;
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1970 || year > 2100) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1) return null; // e.g. 31 February
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Excel stores dates as days since 1899-12-30. */
function fromExcelSerial(serial: number) {
  const date = new Date(Date.UTC(1899, 11, 30) + Math.round(serial) * 86_400_000);
  return dateKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

/** Reads a date cell as YYYY-MM-DD. `order` settles dates like 03/04/2026. */
export function parseDate(cell: Cell, order: DateOrder = "dmy"): string | null {
  if (cell instanceof Date) {
    if (Number.isNaN(cell.getTime())) return null;
    return dateKey(cell.getUTCFullYear(), cell.getUTCMonth() + 1, cell.getUTCDate());
  }
  if (typeof cell === "number")
    return cell > 20_000 && cell < 80_000 ? fromExcelSerial(cell) : null;
  if (typeof cell !== "string") return null;
  const text = westernDigits(cell.trim()).toLowerCase();
  if (!text) return null;

  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(text);
  if (m) return dateKey(+m[1]!, +m[2]!, +m[3]!);

  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b/.exec(text);
  if (m) {
    const [a, b, y] = [+m[1]!, +m[2]!, +m[3]!];
    return order === "dmy" ? dateKey(y, b, a) : dateKey(y, a, b);
  }

  // "16 Dec 2026", "16-Dec-26", "Dec 16, 2026", "December 16 2026"
  m = /^(\d{1,2})[\s-]+([a-z]{3,})\.?[\s,-]+(\d{4}|\d{2})/.exec(text);
  if (m) {
    const month = MONTHS.indexOf(m[2]!.slice(0, 3)) + 1;
    return month ? dateKey(+m[3]!, month, +m[1]!) : null;
  }
  m = /^([a-z]{3,})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4}|\d{2})/.exec(text);
  if (m) {
    const month = MONTHS.indexOf(m[1]!.slice(0, 3)) + 1;
    return month ? dateKey(+m[3]!, month, +m[2]!) : null;
  }
  return null;
}

/**
 * Looks at every "a/b/year" date in a column: a first number above 12 means
 * day-first, a second number above 12 means month-first.
 */
export function detectDateOrder(cells: Cell[]): DateOrder | "ambiguous" {
  let dayFirst = false;
  let monthFirst = false;
  for (const cell of cells) {
    if (typeof cell !== "string") continue;
    const m = /^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/.exec(westernDigits(cell.trim()));
    if (!m) continue;
    if (+m[1]! > 12) dayFirst = true;
    if (+m[2]! > 12) monthFirst = true;
  }
  if (dayFirst && !monthFirst) return "dmy";
  if (monthFirst && !dayFirst) return "mdy";
  return "ambiguous";
}

const INCOME_WORDS = [
  "income",
  "credit",
  "cr",
  "deposit",
  "in",
  "inflow",
  "received",
  "دخل",
  "إيراد",
  "ايراد",
  "دائن",
  "إيداع",
];
const EXPENSE_WORDS = [
  "expense",
  "expenses",
  "debit",
  "dr",
  "withdrawal",
  "out",
  "outflow",
  "spent",
  "payment",
  "مصروف",
  "مصروفات",
  "مدين",
  "سحب",
];

export function parseType(cell: Cell): "income" | "expense" | null {
  const text = String(cell ?? "")
    .trim()
    .toLowerCase();
  if (!text) return null;
  if (INCOME_WORDS.includes(text)) return "income";
  if (EXPENSE_WORDS.includes(text)) return "expense";
  return null;
}

function text(cell: Cell): string {
  if (cell === null || cell === undefined) return "";
  if (cell instanceof Date) return parseDate(cell) ?? "";
  return String(cell).replace(/\s+/g, " ").trim();
}

/* ---------------------------------- Rows ---------------------------------- */

/**
 * Finds the header row: the first of the opening rows whose titles name a
 * date, description and amount (bank exports often start with title lines).
 */
export function findHeaderRow(rows: Cell[][]): number {
  const limit = Math.min(rows.length, 10);
  for (let i = 0; i < limit; i++) {
    if (canImport(guessColumns(rows[i]!))) return i;
  }
  const firstFilled = rows.findIndex((r) => r.some((c) => text(c) !== ""));
  return Math.max(0, firstFilled);
}

export function canImport(mapping: ColumnMapping) {
  return (
    mapping.date !== -1 &&
    mapping.description !== -1 &&
    (mapping.amount !== -1 || mapping.debit !== -1 || mapping.credit !== -1)
  );
}

/** Whether amounts need a rule to tell income from expenses. */
export function needsTypeRule(mapping: ColumnMapping) {
  return mapping.type === -1 && mapping.debit === -1 && mapping.credit === -1;
}

export function buildRows(
  rows: Cell[][],
  mapping: ColumnMapping,
  {
    dateOrder = "dmy",
    typeRule = "sign",
    firstLine = 2,
  }: { dateOrder?: DateOrder; typeRule?: TypeRule; firstLine?: number } = {},
): { rows: ImportRow[]; errors: RowError[] } {
  const out: ImportRow[] = [];
  const errors: RowError[] = [];
  const at = (row: Cell[], field: ImportField) =>
    mapping[field] === -1 ? undefined : row[mapping[field]];

  rows.forEach((row, index) => {
    const line = index + firstLine;
    if (row.every((cell) => text(cell) === "")) return; // blank line

    const date = parseDate(at(row, "date") ?? null, dateOrder);
    if (!date) return void errors.push({ line, reason: "date" });

    let amount = parseAmount(at(row, "amount") ?? null);
    let type: "income" | "expense" | null = parseType(at(row, "type") ?? null);
    if (amount === null || amount === 0) {
      const debit = parseAmount(at(row, "debit") ?? null);
      const credit = parseAmount(at(row, "credit") ?? null);
      if (debit) {
        amount = Math.abs(debit);
        type ??= "expense";
      } else if (credit) {
        amount = Math.abs(credit);
        type ??= "income";
      }
    }
    if (amount === null || amount === 0) return void errors.push({ line, reason: "amount" });
    if (!type) {
      if (typeRule === "sign") type = amount < 0 ? "expense" : "income";
      else type = typeRule;
    }

    const category = text(at(row, "category")).slice(0, 40);
    const description = (text(at(row, "description")) || category).slice(0, 120);
    if (!description) return void errors.push({ line, reason: "description" });
    const notes = text(at(row, "notes")).slice(0, 500);

    out.push({
      date,
      type,
      amount: Math.abs(amount),
      description,
      ...(category ? { category } : {}),
      ...(notes ? { notes } : {}),
    });
  });
  return { rows: out, errors };
}

/** A small CSV people can download to see the expected layout. */
export const SAMPLE_CSV = [
  "Date,Type,Description,Category,Amount,Notes",
  "2026-12-01,income,Monthly salary,Salary,1200.000,",
  "2026-12-02,expense,Weekly groceries,Groceries,-35.750,",
  "2026-12-03,expense,Coffee with friends,Food & Dining,-4.200,Weekend",
].join("\r\n");
