/**
 * Creates (or recreates) a demo account with ~6 months of sample data.
 *
 *   npm run db:seed
 */
import { existsSync } from "node:fs";

if (existsSync(".env")) process.loadEnvFile(".env");

const DEMO_EMAIL = process.env.DEMO_EMAIL ?? "demo@ledgerly.app";
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "demo-password";

async function main() {
  const { eq } = await import("drizzle-orm");
  const { db } = await import("@/db");
  const schema = await import("@/db/schema");
  const { auth } = await import("@/lib/auth");
  const { generateSampleData } = await import("@/server/sample-data");
  const { toDateKey } = await import("@/lib/dates");

  const [existing] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.email, DEMO_EMAIL));

  if (existing) {
    const id = existing.id;
    await db.batch([
      db.delete(schema.transaction).where(eq(schema.transaction.userId, id)),
      db.delete(schema.budget).where(eq(schema.budget.userId, id)),
      db.delete(schema.category).where(eq(schema.category.userId, id)),
      db.delete(schema.session).where(eq(schema.session.userId, id)),
      db.delete(schema.account).where(eq(schema.account.userId, id)),
      db.delete(schema.user).where(eq(schema.user.id, id)),
    ]);
    console.log(`Removed existing demo user ${DEMO_EMAIL}`);
  }

  const { user } = await auth.api.signUpEmail({
    body: { name: "Alex Morgan", email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });

  const count = await generateSampleData(user.id, toDateKey(new Date()), db);
  console.log(`Created demo user ${DEMO_EMAIL} with ${count} transactions.`);
  console.log(`Sign in with: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
