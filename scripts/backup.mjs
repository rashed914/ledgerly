// Writes an encrypted backup of the whole database.
//   BACKUP_DATABASE_URL, BACKUP_DATABASE_TOKEN (read-only is enough), BACKUP_PASSPHRASE
//   node scripts/backup.mjs [output-file]
import { writeFileSync } from "node:fs";

import { createClient } from "@libsql/client";

import { encrypt, literal } from "./backup-format.mjs";

const url = process.env.BACKUP_DATABASE_URL || "file:./data/ledgerly.db";
const db = createClient({ url, authToken: process.env.BACKUP_DATABASE_TOKEN || undefined });
const output = process.argv[2] || `ledgerly-backup-${new Date().toISOString().slice(0, 10)}.bin`;
const PAGE = 1000;

const lines = [`-- Ledgerly backup ${new Date().toISOString()}`];
const objects = (
  await db.execute(
    `select type, name, sql from sqlite_master
     where sql is not null and name not like 'sqlite_%' and name not like 'libsql_%' and name not like '_litestream%'
     order by case type when 'table' then 0 else 1 end, name`,
  )
).rows;

const tables = objects.filter((o) => o.type === "table");
for (const table of tables) lines.push(`${String(table.sql).replace(/\s*\n\s*/g, " ")};`);

// Rows are written parents first (users before their categories, and so on),
// so foreign keys are satisfied at every step of a restore.
const parents = new Map();
for (const table of tables) {
  const { rows } = await db.execute(
    `pragma foreign_key_list("${String(table.name).replaceAll('"', '""')}")`,
  );
  parents.set(table.name, new Set(rows.map((r) => r.table).filter((t) => t !== table.name)));
}
const ordered = [];
const visit = (name, path = new Set()) => {
  if (ordered.includes(name) || path.has(name)) return;
  path.add(name);
  for (const parent of parents.get(name) ?? []) if (parents.has(parent)) visit(parent, path);
  ordered.push(name);
};
for (const table of tables) visit(table.name);

const counts = {};
for (const table of ordered.map((name) => tables.find((t) => t.name === name))) {
  const name = `"${String(table.name).replaceAll('"', '""')}"`;
  counts[table.name] = 0;
  for (let offset = 0; ; offset += PAGE) {
    const { rows, columns } = await db.execute({
      sql: `select * from ${name} order by rowid limit ? offset ?`,
      args: [PAGE, offset],
    });
    const columnList = columns.map((c) => `"${c.replaceAll('"', '""')}"`).join(", ");
    for (const row of rows) {
      const values = columns.map((_, i) => literal(row[i]));
      lines.push(`INSERT INTO ${name} (${columnList}) VALUES (${values.join(", ")});`);
    }
    counts[table.name] += rows.length;
    if (rows.length < PAGE) break;
  }
}
for (const index of objects.filter((o) => o.type !== "table")) {
  lines.push(`${String(index.sql).replace(/\s*\n\s*/g, " ")};`);
}

writeFileSync(output, encrypt(lines.join("\n"), process.env.BACKUP_PASSPHRASE));
console.log(`Backup written to ${output}`);
// Logs of a public repository are public: don't reveal how many users there are.
if (!process.env.CI) console.table(counts);
