import "server-only";

import { db } from "@/db";
import { category } from "@/db/schema";
import { DEFAULT_CATEGORIES } from "@/lib/constants";

export async function createDefaultCategories(userId: string) {
  await db
    .insert(category)
    .values(DEFAULT_CATEGORIES.map((c) => ({ ...c, userId })))
    .onConflictDoNothing();
}
