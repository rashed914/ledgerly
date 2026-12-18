// Prepares a throwaway copy of the database for the load test:
// signs up USERS test accounts (the app must be running with
// LOAD_TEST_DISABLE_RATE_LIMIT=1) and gives each a copy of the demo data.
//   node loadtest/prepare.mjs <database-file> <base-url> [users]
import { createClient } from "@libsql/client";

const [file, base = "http://localhost:3001", count = "50"] = process.argv.slice(2);
if (!file?.endsWith(".db") || file.includes("ledgerly.db")) {
  throw new Error("Pass a throwaway copy of the database, not data/ledgerly.db.");
}
const db = createClient({ url: `file:${file}` });
const PASSWORD = "load-test-password-123";

const demo = (await db.execute("select id from user where email = 'demo@ledgerly.app'")).rows[0];
if (!demo) throw new Error("The demo account (npm run db:seed) must exist in this copy.");
const demoCategories = (
  await db.execute({ sql: "select * from category where user_id = ?", args: [demo.id] })
).rows;
const demoTransactions = (
  await db.execute({ sql: 'select * from "transaction" where user_id = ?', args: [demo.id] })
).rows;

for (let i = 1; i <= Number(count); i++) {
  const email = `load-${i}@loadtest.local`;
  let user = (await db.execute({ sql: "select id from user where email = ?", args: [email] }))
    .rows[0];
  if (!user) {
    const res = await fetch(`${base}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: base },
      body: JSON.stringify({ name: `Load Tester ${i}`, email, password: PASSWORD }),
    });
    if (!res.ok) throw new Error(`Sign-up ${i} failed: ${res.status} ${await res.text()}`);
    user = (await db.execute({ sql: "select id from user where email = ?", args: [email] }))
      .rows[0];
  }
  const stmts = [
    { sql: 'delete from "transaction" where user_id = ?', args: [user.id] },
    { sql: "delete from budget where user_id = ?", args: [user.id] },
    { sql: "delete from category where user_id = ?", args: [user.id] },
  ];
  const ids = new Map();
  for (const c of demoCategories) {
    const id = crypto.randomUUID();
    ids.set(c.id, id);
    stmts.push({
      sql: "insert into category (id, user_id, name, type, color, icon, name_ar) values (?, ?, ?, ?, ?, ?, ?)",
      args: [id, user.id, c.name, c.type, c.color, c.icon, c.name_ar],
    });
  }
  for (const t of demoTransactions) {
    stmts.push({
      sql: 'insert into "transaction" (id, user_id, category_id, type, amount, date, description, notes) values (?, ?, ?, ?, ?, ?, ?, ?)',
      args: [
        crypto.randomUUID(),
        user.id,
        t.category_id ? ids.get(t.category_id) : null,
        t.type,
        t.amount,
        t.date,
        t.description,
        t.notes,
      ],
    });
  }
  await db.batch(stmts, "write");
  process.stdout.write(`\rPrepared ${i}/${count} users`);
}
console.log(
  `\nEach user has ${demoTransactions.length} transactions and ${demoCategories.length} categories.`,
);
