import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env")) process.loadEnvFile(".env");

const url = process.env.DATABASE_URL ?? "file:./data/ledgerly.db";
const isRemote = url.startsWith("libsql://") || url.startsWith("https://");

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: isRemote ? "turso" : "sqlite",
  casing: "snake_case",
  dbCredentials: isRemote ? { url, authToken: process.env.DATABASE_AUTH_TOKEN } : { url },
  strict: true,
  verbose: true,
});
