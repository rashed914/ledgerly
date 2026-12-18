"use server";

import { and, eq, gte, lte } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { refresh } from "next/cache";

import { db } from "@/db";
import { category, transaction } from "@/db/schema";
import { categoryAliases, normalizeCategoryName } from "@/i18n/category-names";
import { CATEGORY_COLORS, MAX_CATEGORIES } from "@/lib/constants";
import { toMinorUnits } from "@/lib/money";
import { importSchema, type ImportInput } from "@/lib/validations";
import { failure, type ActionResult } from "@/server/action-result";
import { safeAction } from "@/server/safe-action";
import { requireUser } from "@/server/session";

const BATCH = 500;

/**
 * Adds transactions read from a CSV or Excel file. Category names are matched
 * in either language; unknown ones become new categories. Rows already in the
 * account (same date, type, amount and description) can be skipped.
 */
export const importTransactions = safeAction(async function importTransactions(
  input: ImportInput,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = importSchema.safeParse(input);
  if (!parsed.success) return failure("importInvalid");
  const { rows, skipDuplicates } = parsed.data;

  // Categories, matched by any spelling and kept per type.
  const existing = await db
    .select({ id: category.id, name: category.name, nameAr: category.nameAr, type: category.type })
    .from(category)
    .where(eq(category.userId, user.id));
  const lookup = new Map<string, string>();
  for (const c of existing) {
    for (const alias of categoryAliases(c.name, c.nameAr)) lookup.set(`${c.type}:${alias}`, c.id);
  }
  const newCategories: (typeof category.$inferInsert)[] = [];
  let colorIndex = existing.length;
  const categoryIdFor = (name: string | undefined, type: "income" | "expense") => {
    if (!name) return null;
    const key = `${type}:${normalizeCategoryName(name)}`;
    const found = lookup.get(key);
    if (found) return found;
    const id = crypto.randomUUID();
    newCategories.push({
      id,
      userId: user.id,
      name,
      type,
      color: CATEGORY_COLORS[colorIndex++ % CATEGORY_COLORS.length]!,
      icon: "circle-ellipsis",
    });
    lookup.set(key, id);
    return id;
  };

  // Count what is already there, so a file can be imported twice safely while
  // repeated identical purchases inside one file are still kept.
  const keyOf = (r: { date: string; type: string; amount: number; description: string }) =>
    `${r.date}|${r.type}|${r.amount}|${r.description.trim().toLowerCase()}`;
  const already = new Map<string, number>();
  if (skipDuplicates) {
    const dates = rows.map((r) => r.date).sort();
    const inRange = await db
      .select({
        date: transaction.date,
        type: transaction.type,
        amount: transaction.amount,
        description: transaction.description,
      })
      .from(transaction)
      .where(
        and(
          eq(transaction.userId, user.id),
          gte(transaction.date, dates[0]!),
          lte(transaction.date, dates.at(-1)!),
        ),
      );
    for (const t of inRange) already.set(keyOf(t), (already.get(keyOf(t)) ?? 0) + 1);
  }

  const values: (typeof transaction.$inferInsert)[] = [];
  let skipped = 0;
  for (const row of rows) {
    const amount = toMinorUnits(row.amount.toFixed(3));
    const key = keyOf({ ...row, amount });
    const seen = already.get(key) ?? 0;
    if (seen > 0) {
      already.set(key, seen - 1);
      skipped++;
      continue;
    }
    values.push({
      userId: user.id,
      type: row.type,
      amount,
      date: row.date,
      categoryId: categoryIdFor(row.category, row.type),
      description: row.description,
      notes: row.notes || null,
    });
  }

  if (existing.length + newCategories.length > MAX_CATEGORIES) return failure("tooManyCategories");

  // One atomic batch: either everything is saved or nothing is.
  const statements: BatchItem<"sqlite">[] = [];
  if (newCategories.length > 0) statements.push(db.insert(category).values(newCategories));
  for (let i = 0; i < values.length; i += BATCH) {
    statements.push(db.insert(transaction).values(values.slice(i, i + BATCH)));
  }
  const [first, ...rest] = statements;
  if (first) await db.batch([first, ...rest]);

  refresh();
  return {
    ok: true,
    message: "importDone",
    values: { added: values.length, skipped, created: newCategories.length },
  };
});
