import { lt } from "drizzle-orm";
import { NextResponse, connection, type NextRequest } from "next/server";

import { db } from "@/db";
import { rateLimit, session, verification } from "@/db/schema";
import { reportError } from "@/lib/report-error";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Daily clean-up, run by Vercel Cron (see vercel.json; free on Hobby):
 * removes expired sign-ins, expired verification codes and old sign-in
 * attempt counters. Only Vercel can call it, using the CRON_SECRET variable.
 */
export async function GET(request: NextRequest) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  try {
    const [sessions, verifications, attempts] = await db.batch([
      db.delete(session).where(lt(session.expiresAt, now)),
      db.delete(verification).where(lt(verification.expiresAt, now)),
      db.delete(rateLimit).where(lt(rateLimit.lastRequest, now.getTime() - DAY_MS)),
    ]);
    return NextResponse.json(
      {
        removed: {
          expiredSessions: sessions.rowsAffected,
          expiredVerifications: verifications.rowsAffected,
          oldRateLimitCounters: attempts.rowsAffected,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    await reportError(error, { job: "cleanup" });
    return NextResponse.json({ error: "Clean-up failed" }, { status: 500 });
  }
}
