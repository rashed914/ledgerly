import { sql } from "drizzle-orm";
import { NextResponse, connection } from "next/server";

import { db } from "@/db";

const DB_CHECK_TIMEOUT_MS = 3000;

/**
 * Health check for uptime monitors: 200 when the app and its database answer,
 * 503 when the database doesn't. It reveals nothing private.
 */
export async function GET() {
  await connection(); // always run live, never from a cache
  const started = performance.now();
  let database: "ok" | "down" = "ok";
  try {
    await Promise.race([
      db.run(sql`select 1`),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), DB_CHECK_TIMEOUT_MS),
      ),
    ]);
  } catch {
    database = "down";
  }
  const ok = database === "ok";
  return NextResponse.json(
    {
      status: ok ? "ok" : "degraded",
      database,
      databaseLatencyMs: Math.round(performance.now() - started),
      version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
      time: new Date().toISOString(),
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
