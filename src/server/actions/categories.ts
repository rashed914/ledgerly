"use server";

import { and, count, eq, ne } from "drizzle-orm";
import { refresh } from "next/cache";

import { db } from "@/db";
import { budget, category, transaction } from "@/db/schema";
import { MAX_CATEGORIES } from "@/lib/constants";
import { categorySchema, type CategoryValues } from "@/lib/validations";
import { failure, validationError, type ActionResult } from "@/server/action-result";
import { safeAction } from "@/server/safe-action";
import { requireUser } from "@/server/session";

async function nameTaken(userId: string, values: CategoryValues, excludeId?: string) {
  const conditions = [
    eq(category.userId, userId),
    eq(category.name, values.name),
    eq(category.type, values.type),
  ];
  if (excludeId) conditions.push(ne(category.id, excludeId));
  const [row] = await db
    .select({ id: category.id })
    .from(category)
    .where(and(...conditions));
  return Boolean(row);
}

export const createCategory = safeAction(async function createCategory(
  input: CategoryValues,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  if (await nameTaken(user.id, parsed.data)) {
    return failure(
      parsed.data.type === "income" ? "incomeCategoryExists" : "expenseCategoryExists",
    );
  }
  const [{ owned }] = await db
    .select({ owned: count() })
    .from(category)
    .where(eq(category.userId, user.id));
  if (owned >= MAX_CATEGORIES) return failure("tooManyCategories");
  await db
    .insert(category)
    .values({ ...parsed.data, nameAr: parsed.data.nameAr || null, userId: user.id });
  refresh();
  return { ok: true, message: "categoryCreated" };
});

export const updateCategory = safeAction(async function updateCategory(
  id: string,
  input: CategoryValues,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const [existing] = await db
    .select({ type: category.type })
    .from(category)
    .where(and(eq(category.id, id), eq(category.userId, user.id)));
  if (!existing) return failure("categoryNotFound");
  if (existing.type !== parsed.data.type) {
    return failure("categoryTypeLocked");
  }
  if (await nameTaken(user.id, parsed.data, id)) {
    return failure(
      parsed.data.type === "income" ? "incomeCategoryExists" : "expenseCategoryExists",
    );
  }

  await db
    .update(category)
    .set({ ...parsed.data, nameAr: parsed.data.nameAr || null })
    .where(and(eq(category.id, id), eq(category.userId, user.id)));
  refresh();
  return { ok: true, message: "categoryUpdated" };
});

export const deleteCategory = safeAction(async function deleteCategory(
  id: string,
): Promise<ActionResult> {
  const user = await requireUser();
  const [existing] = await db
    .select({ id: category.id })
    .from(category)
    .where(and(eq(category.id, id), eq(category.userId, user.id)));
  if (!existing) return failure("categoryNotFound");

  // Explicit cleanup keeps behaviour identical whether or not the database
  // enforces foreign keys. Transactions are kept as "Uncategorized".
  await db.batch([
    db
      .update(transaction)
      .set({ categoryId: null })
      .where(and(eq(transaction.userId, user.id), eq(transaction.categoryId, id))),
    db.delete(budget).where(and(eq(budget.userId, user.id), eq(budget.categoryId, id))),
    db.delete(category).where(and(eq(category.id, id), eq(category.userId, user.id))),
  ]);
  refresh();
  return { ok: true, message: "categoryDeleted" };
});
