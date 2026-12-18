// Shared by backup.mjs and restore.mjs: encrypted, compressed SQL dumps.
// Format: "LEDGERLY-BACKUP-1\n" + salt(16) + iv(12) + tag(16) + AES-256-GCM(gzip(sql)).
// The key is derived from your passphrase with scrypt; without it the file is unreadable.
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";

const MAGIC = Buffer.from("LEDGERLY-BACKUP-1\n");
const KEY_OPTIONS = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function key(passphrase, salt) {
  if (!passphrase || passphrase.length < 12) {
    throw new Error("BACKUP_PASSPHRASE must be at least 12 characters.");
  }
  return scryptSync(passphrase, salt, 32, KEY_OPTIONS);
}

export function encrypt(sqlText, passphrase) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(passphrase, salt), iv);
  const body = Buffer.concat([cipher.update(gzipSync(sqlText)), cipher.final()]);
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), body]);
}

export function decrypt(file, passphrase) {
  if (!file.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error("Not a Ledgerly backup file.");
  let offset = MAGIC.length;
  const take = (n) => file.subarray(offset, (offset += n));
  const salt = take(16);
  const iv = take(12);
  const tag = take(16);
  const decipher = createDecipheriv("aes-256-gcm", key(passphrase, salt), iv);
  decipher.setAuthTag(tag);
  try {
    return gunzipSync(
      Buffer.concat([decipher.update(file.subarray(offset)), decipher.final()]),
    ).toString("utf8");
  } catch {
    throw new Error("Wrong passphrase, or the file is damaged.");
  }
}

/** SQLite literal for one value. */
export function literal(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number" || typeof value === "bigint") return String(value);
  if (typeof value === "boolean") return value ? "1" : "0";
  if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) {
    return `X'${Buffer.from(value instanceof ArrayBuffer ? value : value.buffer).toString("hex")}'`;
  }
  // Line breaks are written as char(10)/char(13) so every statement stays on one line.
  return String(value)
    .split(/(\r|\n)/)
    .map((part) =>
      part === "\n" ? "char(10)" : part === "\r" ? "char(13)" : `'${part.replaceAll("'", "''")}'`,
    )
    .join(" || ");
}

/** Splits a dump into statements (one per line; values never contain raw newlines). */
export function statements(sqlText) {
  return sqlText
    .split("\n")
    .filter((line) => line.trim() && !line.startsWith("--"))
    .map((line) => line.replace(/;\s*$/, ""));
}
