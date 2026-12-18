import "server-only";

import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

import { env } from "@/env";
import { createDatabaseFetch, toHttpUrl } from "./resilience";
import * as schema from "./schema";

/**
 * One client per server instance, reused by every request it handles (and kept
 * across hot reloads in development). Turso is reached over stateless HTTPS
 * with a timeout and safe retries on every request; see ./resilience.
 */
const globalForDb = globalThis as unknown as { libsql?: Client };

const client =
  globalForDb.libsql ??
  createClient({
    url: toHttpUrl(env.DATABASE_URL),
    authToken: env.DATABASE_AUTH_TOKEN,
    fetch: createDatabaseFetch(),
  });

globalForDb.libsql = client;

export const db = drizzle(client, { schema, casing: "snake_case" });
export type Database = typeof db;
