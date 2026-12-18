"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";

import { db } from "@/db";
import { category, transaction } from "@/db/schema";
import { toMinorUnits } from "@/lib/money";
import { transactionSchema, type TransactionInput } from "@/lib/validations";
import { failure, validationError, type ActionResult, type ToastKey } from "@/server/action-result";
import { safeAction } from "@/server/safe-action";
import { requireUser } from "@/server/session";

async function assertCategory(
  userId: string,
  categoryId: string,
  type: string,
): Promise<ToastKey | null> {
  const [row] = await db
    .select({ id: category.id, type: category.type })
    .from(category)
    .where(and(eq(category.id, categoryId), eq(category.userId, userId)));
  if (!row) return "categoryGone";
  if (row.type !== type) {
    return type === "income" ? "chooseIncomeCategory" : "chooseExpenseCategory";
  }
  return null;
}

export const createTransaction = safeAction(async function createTransaction(
  input: TransactionInput,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const values = parsed.data;

  const categoryError = await assertCategory(user.id, values.categoryId, values.type);
  if (categoryError) return failure(categoryError);

  await db.insert(transaction).values({
    userId: user.id,
    type: values.type,
    amount: toMinorUnits(values.amount),
    date: values.date,
    categoryId: values.categoryId,
    description: values.description,
    notes: values.notes || null,
  });

  refresh();
  return { ok: true, message: "transactionAdded" };
});

export const updateTransaction = safeAction(async function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const values = parsed.data;

  const categoryError = await assertCategory(user.id, values.categoryId, values.type);
  if (categoryError) return failure(categoryError);

  const result = await db
    .update(transaction)
    .set({
      type: values.type,
      amount: toMinorUnits(values.amount),
      date: values.date,
      categoryId: values.categoryId,
      description: values.description,
      notes: values.notes || null,
    })
    .where(and(eq(transaction.id, id), eq(transaction.userId, user.id)));

  if (result.rowsAffected === 0) return failure("transactionNotFound");
  refresh();
  return { ok: true, message: "transactionUpdated" };
});

export const deleteTransactions = safeAction(async function deleteTransactions(
  ids: string[],
): Promise<ActionResult> {
  const user = await requireUser();
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500) {
    return failure("nothingToDelete");
  }
  const result = await db
    .delete(transaction)
    .where(and(eq(transaction.userId, user.id), inArray(transaction.id, ids.map(String))));

  refresh();
  return {
    ok: true,
    message: "transactionsDeleted",
    values: { count: result.rowsAffected },
  };
});
