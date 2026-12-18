<div align="center">

# Ledgerly

**Personal finance that tells you what's next.**

Log income and expenses, set monthly budgets, explore clear charts and category breakdowns — and get
spending forecasts and anomaly alerts like _"You spent 60% more on Food & Dining this month."_

**[Live demo →](https://ledgerly-gold-six.vercel.app)** &nbsp;·&nbsp; sign in with _Explore the demo account_

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-149eca?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss)
![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-c5f74f?logo=drizzle)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

</div>

---

## Features

| Area                    | What you get                                                                                                                                                                                                                                                                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Transactions**        | Add, edit and delete income/expenses; search, filter by month, type and category; bulk delete; pagination; CSV export; **import from CSV or Excel (.xlsx)** with automatic column matching (English or Arabic headers, debit/credit bank statements), a preview, duplicate skipping and auto-created categories.                         |
| **Budgets**             | A monthly limit per expense category, with live progress, remaining amount and a projected month-end bar.                                                                                                                                                                                                                                |
| **Dashboard**           | KPIs with month-over-month change, 12-month income vs. expenses chart, category breakdown, budget snapshot and recent activity. Browse any past month.                                                                                                                                                                                   |
| **Spending forecast**   | Pattern-aware month-end projection with a likely range, cumulative spending chart vs. your typical month, and a trend-based forecast for next month.                                                                                                                                                                                     |
| **Anomaly alerts**      | Category spikes and drops, unusual new spending, overall spending changes, unusually large purchases, budgets exceeded or at risk, and savings-rate feedback.                                                                                                                                                                            |
| **Reports**             | 12-month stacked spending by category, monthly summary table (income, expenses, net, savings rate) and top categories.                                                                                                                                                                                                                   |
| **Categories**          | Sensible defaults on sign-up; create, edit (color + icon) and delete. Deleting keeps transactions as "Uncategorized".                                                                                                                                                                                                                    |
| **Accounts & settings** | Email/password auth, display currency, one-click sample data, and a full data reset.                                                                                                                                                                                                                                                     |
| **Languages**           | English and Arabic with a one-click switch on every page. Arabic gets a full right-to-left layout, an Arabic typeface, translated alerts and categories (custom categories are translated automatically, or you can give each one its own Arabic name), and localized dates and amounts.                                                 |
| **Install as an app**   | Installable on phones and computers ("Install app" on Android/Chrome, "Add to Home Screen" on iPhone). An "Install app" button and a phone banner install it in one tap where the browser allows it, and show a short step-by-step guide on iPhone and iPad. Opens full-screen with its own icon and shows a friendly page when offline. |
| **Experience**          | Responsive layout with a collapsible sidebar, light/dark/system themes, skeleton loading states, toasts, keyboard-accessible dialogs, and a colorblind-safe validated chart palette.                                                                                                                                                     |

## Tech stack

| Layer     | Choice                                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Framework | [Next.js 16](https://nextjs.org) App Router with Cache Components, Partial Prerendering and Server Actions                           |
| Language  | TypeScript (strict)                                                                                                                  |
| UI        | [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) (Radix primitives), [Lucide](https://lucide.dev) icons |
| Charts    | [Recharts](https://recharts.org) via shadcn chart components                                                                         |
| Database  | SQLite locally / [Turso](https://turso.tech) (libSQL) in production                                                                  |
| ORM       | [Drizzle ORM](https://orm.drizzle.team) + Drizzle Kit migrations                                                                     |
| Auth      | [Better Auth](https://better-auth.com) (email & password, database sessions)                                                         |
| i18n      | [next-intl](https://next-intl.dev) with locale-prefixed routes (`/` English, `/ar` Arabic) and right-to-left support                 |
| Forms     | React Hook Form + [Zod](https://zod.dev) schemas shared by client and server                                                         |
| Quality   | ESLint, Prettier (+ Tailwind class sorting), Vitest, GitHub Actions CI                                                               |

## Getting started

**Prerequisites:** Node.js 20.9+ (24 recommended).

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# then set BETTER_AUTH_SECRET, e.g. with: openssl rand -base64 32

# 3. Create the database
npm run db:migrate

# 4. (Optional) create a demo account with 6 months of sample data
npm run db:seed        # demo@ledgerly.app / demo-password

# 5. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). New accounts can also load sample data from the dashboard or **Settings → Data**.

## Scripts

| Command               | Description                                  |
| --------------------- | -------------------------------------------- |
| `npm run dev`         | Start the development server                 |
| `npm run build`       | Production build                             |
| `npm start`           | Serve the production build                   |
| `npm run check`       | Typecheck, lint and test in one go           |
| `npm run typecheck`   | Generate route types and run `tsc`           |
| `npm run lint`        | ESLint                                       |
| `npm test`            | Unit tests (Vitest)                          |
| `npm run format`      | Format with Prettier                         |
| `npm run db:generate` | Generate a migration from schema changes     |
| `npm run db:migrate`  | Apply migrations                             |
| `npm run db:studio`   | Browse the database in Drizzle Studio        |
| `npm run db:seed`     | (Re)create the demo account with sample data |

## Environment variables

| Variable                      | Required   | Description                                                               |
| ----------------------------- | ---------- | ------------------------------------------------------------------------- |
| `DATABASE_URL`                | yes        | `file:./data/ledgerly.db` locally, or `libsql://<db>.turso.io`            |
| `DATABASE_AUTH_TOKEN`         | remote     | Turso / libSQL auth token                                                 |
| `BETTER_AUTH_SECRET`          | yes        | At least 32 random characters                                             |
| `BETTER_AUTH_URL`             | yes        | Public URL of the app, e.g. `https://ledgerly.example.com`                |
| `NEXT_PUBLIC_SHOW_DEMO_LOGIN` | no         | `"true"` shows an "Explore the demo account" button on the sign-in page   |
| `CRON_SECRET`                 | production | Random string; only Vercel Cron can then run the daily clean-up           |
| `NEXT_PUBLIC_SENTRY_DSN`      | no         | Turns on error tracking with Sentry's free plan (see `docs/FREE-TIER.md`) |

Variables are validated at startup with Zod (`src/env.ts`), so misconfiguration fails fast with a clear message.

## How forecasts and alerts work

All analytics live in [`src/lib/analytics`](src/lib/analytics) as pure, fully unit-tested functions.

**Month-end forecast** — Instead of naively extrapolating the daily average (which would treat rent paid on the
1st as a daily habit), Ledgerly builds your _typical month_ from the previous three months and splits it into
"spent by today" and "spent in the rest of the month". The remaining part is scaled by how this month is running
compared with the same days historically; that adjustment is damped early in the month so one expensive day
can't explode the projection. Per-category forecasts additionally blend the pattern with an even spread, since
individual purchase timing is noisy. A likely range narrows as the month progresses.

**Next-month forecast** — A blend of a least-squares linear trend and a weighted moving average over complete
months, which stays stable on short, noisy histories.

**Anomaly alerts** — For a month in progress, each category is compared with the _same window of days_ in the
previous months (e.g. 1st–16th vs. 1st–16th), so mid-month alerts are fair. Changes must be both relative
(e.g. +25% / +50%) and material (a share of your typical spending) to surface. Alerts are ranked by severity:

- **Critical** — a budget is already exceeded
- **Warning** — a budget is on pace to be exceeded, a category is up 50%+, overall spending is up 20%+, or expenses exceed income
- **Info** — a category is up 25%+, spending in a category you don't usually use, or a purchase 3× your typical one in that category
- **Positive** — regular spending is down meaningfully, or you're saving 20%+ of income

Thresholds live in one place (`THRESHOLDS` in `anomalies.ts`).

## Project structure

```
src/
├── app/
│   ├── [locale]/
│   │   ├── (app)/        # Authenticated area: dashboard, transactions, budgets, reports, categories, settings
│   │   ├── (auth)/       # Sign-in and sign-up
│   │   └── page.tsx      # Public landing page
│   └── api/              # Better Auth, CSV export, health check and daily clean-up
├── components/
│   ├── features/         # Feature components (dashboard widgets, dialogs, tables, forms)
│   ├── shell/            # Sidebar and user menu
│   └── ui/               # shadcn/ui primitives
├── db/                   # Drizzle schema, client, timeouts and retries
├── i18n/                 # Locale routing, translated category names, translation helpers
├── lib/
│   ├── analytics/        # Forecasting and anomaly detection (pure + tested)
│   ├── export/           # CSV serialisation (tested)
│   └── ...               # Money/date helpers, validation schemas, constants
├── server/
│   ├── actions/          # Server Actions (validated, user-scoped mutations)
│   ├── queries.ts        # Read models for each page
│   └── session.ts        # Data Access Layer: session verification
└── proxy.ts              # Optimistic route protection
messages/                 # English and Arabic translations
drizzle/                  # SQL migrations
scripts/                  # Demo seeding, encrypted backup and restore
loadtest/                 # 1,000-user load test (k6 and Node.js) and results
docs/                     # Backups and restore, free-plan limits
```

## Security

- Every query and mutation is scoped to the signed-in user; ownership is re-checked server-side on every write.
- Sessions are stored in the database. A signed, 5-minute session cookie spares a database lookup on most requests,
  so a revoked session stops working within 5 minutes.
- Sign-in and sign-up are rate-limited per IP address, with counters kept in the database.
- Passwords are hashed by Better Auth; inputs are validated with Zod on the server, not just the client.
- Money is stored as integers in thousandths of the currency unit, so amounts are exact for every currency,
  including three-decimal ones such as the Bahraini dinar.
- CSV export neutralises spreadsheet formula injection.
- Security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS) are set globally.

## Deployment

Ledgerly runs on [Vercel](https://vercel.com) with a [Turso](https://turso.tech) database, both on their free plans.

1. Import the repository into Vercel (or run `vercel link`).
2. Add the **Turso Cloud** integration from the Vercel Marketplace and connect it to the project. It provides
   `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`, which the app uses when `DATABASE_URL` / `DATABASE_AUTH_TOKEN`
   are not set.
3. Set `BETTER_AUTH_SECRET` (and optionally `NEXT_PUBLIC_SHOW_DEMO_LOGIN="true"`). On Vercel, `BETTER_AUTH_URL`
   defaults to the project's production domain, and preview deployment URLs are trusted automatically.
4. Apply the schema and, optionally, the demo account against the production database:

   ```bash
   vercel env pull .env.production.local --environment=production
   node --env-file=.env.production.local node_modules/drizzle-kit/bin.cjs migrate
   ```

5. Deploy with `vercel --prod`, or connect the Git repository so every push to `main` goes live automatically (this
   is how the live demo is deployed).

Any other Node.js host works too: set the variables from the table above and run `npm run build && npm start`.

## Operations

| Topic            | Where                                                                                                                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Health check     | `GET /api/health` returns `200 ok` or `503 degraded` with the database status and latency. A GitHub Action checks it every 30 minutes and emails you if it fails.                             |
| Errors           | Each page has a friendly error screen with **Retry**; failed actions show "nothing was changed, try again". Errors go to the Vercel logs, and to Sentry when `NEXT_PUBLIC_SENTRY_DSN` is set. |
| Database outages | Every database request has a 10-second timeout and up to 2 retries with backoff for connection errors and rate limits. The home page keeps working with the database down.                    |
| Daily clean-up   | Vercel Cron calls `/api/cron/cleanup` at 03:00 UTC to remove expired sessions, codes and rate-limit counters.                                                                                 |
| Backups          | Daily encrypted backup by GitHub Actions, plus Turso's point-in-time restore: [docs/BACKUPS.md](docs/BACKUPS.md).                                                                             |
| Free-plan limits | What each free plan allows and where to watch it: [docs/FREE-TIER.md](docs/FREE-TIER.md).                                                                                                     |
| Load test        | 1,000 simulated users and the results: [loadtest/README.md](loadtest/README.md).                                                                                                              |

## License

[MIT](LICENSE)
