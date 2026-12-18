# Staying on the free plans

Ledgerly runs entirely on free plans. None of them asks for a card, and none of them can
charge you: when a monthly allowance runs out, the service **pauses or slows down** until
the next month instead of billing. This page lists the allowances, what uses them, and
where to watch them.

| Service                                | Plan                    | What happens at the limit                                                          |
| -------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------- |
| Vercel (hosting)                       | Hobby                   | The project is paused until the 30-day window resets. Never charged.               |
| Turso (database)                       | Free                    | Requests are refused until the month resets; the free plan has no overage billing. |
| GitHub Actions (backups, uptime check) | Free, public repository | Unlimited minutes for public repositories.                                         |
| Sentry (error tracking, optional)      | Developer               | Errors past 5,000 a month are dropped. Never charged.                              |

## Vercel Hobby

**Allowances that matter for this app (per month):** 4 hours of Active CPU,
1,000,000 function invocations, 360 GB-hours of memory, and 100 GB of data transfer.

- **What uses them:** each signed-in page costs about 33 ms of CPU (measured, see
  `loadtest/README.md`), so 4 hours is roughly **400,000 signed-in page views a month**.
  The home and sign-in pages are pre-built and served from Vercel's CDN, so they cost
  almost nothing.
- **Alerts:** Hobby sends an email and shows a dashboard banner automatically as you
  approach and reach a limit. Nothing to switch on.
- **Where to watch:** vercel.com → your project → **Usage** tab.
- **Don't:** turn on "Spend Management" or upgrade to Pro: those are the paid features.

## Turso Free

**Allowances:** 500 million rows read, 10 million rows written, 5 GB of storage.

- **What uses them:** every page reads only the signed-in user's rows through an index
  (no full-table scans; checked with `EXPLAIN QUERY PLAN`), roughly a few hundred rows
  per dashboard view for an active user, so reads are far from the limit before Vercel's
  CPU allowance is.
- **Where to watch:** app.turso.tech → **Usage**. Look now and then; the daily backup
  (see `docs/BACKUPS.md`) reads every row once, about 30 × your row count a month.
- **Don't:** add a payment method or switch to a paid plan; the free plan simply stops at
  the limit instead of billing.

## About Supabase

Ledgerly doesn't use Supabase: its database is Turso (SQLite), which was the free option
built into Vercel. There is nothing to set up there. If you ever add a Supabase project,
its free plan has fixed limits and never charges; just don't upgrade the organization to a
paid plan.

## Built-in protections that keep usage down

- **Sign-in rate limits:** 5 sign-in attempts a minute and 3 sign-ups every 10 minutes per
  IP address, 100 requests a minute overall, stored in the database so they hold across
  servers.
- **Session cache:** a signed 5-minute cookie means most pages don't query the
  session table at all.
- **Caps:** 20 transactions per page, 100 categories per user, 20,000 rows per export.
- **Daily clean-up** (`/api/cron/cleanup`, Vercel Cron, free): removes expired sign-ins,
  expired verification codes and old rate-limit counters at 03:00 UTC.
- **Static pages and long browser caching** for icons and the app shell.

## Optional: error alerts with Sentry (free)

1. Create a free account at sentry.io (Developer plan, no card needed) and a
   **Next.js** project.
2. Copy its DSN and add it in Vercel → Settings → Environment Variables as
   `NEXT_PUBLIC_SENTRY_DSN` (Production), then redeploy.

Without a DSN the app keeps working and errors go to the Vercel logs only. Sentry sends
an email for each new kind of error, so you see a problem before users report it.

## Load testing

Never run the load test against the live site: one run would use a large part of the
monthly allowances above. Run it locally as described in `loadtest/README.md`.
