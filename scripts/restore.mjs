// Restores an encrypted backup into an EMPTY database (never into the live one directly).
//   RESTORE_DATABASE_URL, RESTORE_DATABASE_TOKEN, BACKUP_PASSPHRASE
//   node scripts/restore.mjs <backup-file>
// To only check a backup can be read, add --check (nothing is written).
import { readFileSync } from "node:fs";

import { createClient } from "@libsql/client";

import { decrypt, statements } from "./backup-format.mjs";

const file = process.argv[2];
if (!file) throw new Error("Usage: node scripts/restore.mjs <backup-file> [--check]");
const sqlText = decrypt(readFileSync(file), process.env.BACKUP_PASSPHRASE);
const all = statements(sqlText);
const inserts = all.filter((s) => s.startsWith("INSERT")).length;
console.log(
  process.env.CI
    ? "Backup is readable."
    : `Backup is readable: ${all.length - inserts} tables/indexes, ${inserts} rows.`,
);
if (process.argv.includes("--check")) process.exit(0);

const url = process.env.RESTORE_DATABASE_URL;
if (!url) throw new Error("Set RESTORE_DATABASE_URL to the empty database to restore into.");
const db = createClient({ url, authToken: process.env.RESTORE_DATABASE_TOKEN || undefined });
const existing = await db.execute(
  "select count(*) as n from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like 'libsql_%' and name not like '_litestream%'",
);
if (Number(existing.rows[0].n) > 0) {
  throw new Error("The target database is not empty. Restore into a new, empty database.");
}
const BATCH = 500;
for (let i = 0; i < all.length; i += BATCH) {
  await db.batch(all.slice(i, i + BATCH), "write");
  process.stdout.write(`\rRestored ${Math.min(i + BATCH, all.length)} / ${all.length} statements`);
}
console.log("\nDone.");
