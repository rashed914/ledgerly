"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";

import { db } from "@/db";
import { budget, category } from "@/db/schema";
import { toMinorUnits } from "@/lib/money";
import { budgetSchema, type BudgetInput } from "@/lib/validations";
import { failure, validationError, type ActionResult } from "@/server/action-result";
import { safeAction } from "@/server/safe-action";
import { requireUser } from "@/server/session";

export const saveBudget = safeAction(async function saveBudget(
  input: BudgetInput,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = budgetSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { categoryId, amount } = parsed.data;

  const [owned] = await db
    .select({ id: category.id, type: category.type })
    .from(category)
    .where(and(eq(category.id, categoryId), eq(category.userId, user.id)));
  if (!owned) return failure("categoryNotFound");
  if (owned.type !== "expense") return failure("budgetExpenseOnly");

  const minor = toMinorUnits(amount);
  await db
    .insert(budget)
    .values({ userId: user.id, categoryId, amount: minor })
    .onConflictDoUpdate({
      target: [budget.userId, budget.categoryId],
      set: { amount: minor, updatedAt: new Date() },
    });

  refresh();
  return { ok: true, message: "budgetSaved" };
});

export const deleteBudget = safeAction(async function deleteBudget(
  categoryId: string,
): Promise<ActionResult> {
  const user = await requireUser();
  await db
    .delete(budget)
    .where(and(eq(budget.userId, user.id), eq(budget.categoryId, String(categoryId))));
  refresh();
  return { ok: true, message: "budgetRemoved" };
});
