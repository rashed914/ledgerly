"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { headers } from "next/headers";

import { db } from "@/db";
import { budget, category, transaction, user as userTable } from "@/db/schema";
import { auth } from "@/lib/auth";
import { toDateKey } from "@/lib/dates";
import { profileSchema, type ProfileValues } from "@/lib/validations";
import { failure, validationError, type ActionResult } from "@/server/action-result";
import { createDefaultCategories } from "@/server/categories";
import { generateSampleData } from "@/server/sample-data";
import { safeAction } from "@/server/safe-action";
import { requireUser } from "@/server/session";

export const updateProfile = safeAction(async function updateProfile(
  input: ProfileValues,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  await db
    .update(userTable)
    .set({
      name: parsed.data.name,
      nameAr: parsed.data.nameAr || null,
      currency: parsed.data.currency,
    })
    .where(eq(userTable.id, user.id));

  // Re-read the session so the cached copy in the cookie shows the new name
  // and currency straight away.
  await auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
  refresh();
  return { ok: true, message: "profileUpdated" };
});

export const loadSampleData = safeAction(async function loadSampleData(): Promise<ActionResult> {
  const user = await requireUser();
  const [existing] = await db
    .select({ id: transaction.id })
    .from(transaction)
    .where(eq(transaction.userId, user.id))
    .limit(1);
  if (existing) {
    return failure("sampleNeedsEmpty");
  }

  await createDefaultCategories(user.id);
  const count = await generateSampleData(user.id, toDateKey(new Date()));
  refresh();
  return { ok: true, message: "sampleLoaded", values: { count } };
});

export const resetData = safeAction(async function resetData(): Promise<ActionResult> {
  const user = await requireUser();
  await db.batch([
    db.delete(transaction).where(eq(transaction.userId, user.id)),
    db.delete(budget).where(eq(budget.userId, user.id)),
    db.delete(category).where(eq(category.userId, user.id)),
  ]);
  await createDefaultCategories(user.id);
  refresh();
  return { ok: true, message: "dataCleared" };
});
