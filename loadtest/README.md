# Load testing

Two equivalent scripts simulate up to **1,000 people using Ledgerly at once**: one in five
browse the home and sign-in pages, the rest sign in and move through the dashboard,
transactions, budgets and reports, pausing a few seconds between pages like real people.

- `k6.js`: for [k6](https://k6.io) (free, open source): `k6 run -e BASE_URL=http://localhost:3001 loadtest/k6.js`
- `run.mjs`: the same scenario with plain Node.js, no install needed.

**Never point these at the live site.** A test run uses a large share of the free monthly
allowances on Vercel and Turso, and the project would be paused until the next month.

## How to run

```powershell
# 1. Build, and copy the local database (the test writes 50 test accounts into the copy)
npm run build
Copy-Item data/ledgerly.db $env:TEMP/loadtest.db

# 2. Start the app on the copy (rate limits are off for this local run only)
$env:DATABASE_URL = "file:$env:TEMP/loadtest.db"; $env:LOAD_TEST_DISABLE_RATE_LIMIT = "1"
$env:BETTER_AUTH_URL = "http://localhost:3003"; npx next start -p 3003

# 3. In a second terminal: create 50 test users with demo data, then run the test
node loadtest/prepare.mjs "$env:TEMP/loadtest.db" http://localhost:3003 50
node loadtest/run.mjs http://localhost:3003 50 1000
```

## Results (December 2026, one Windows laptop, one Node.js process)

| Users at once | Pages per second | Typical page time (p50) | Slowest 5% (p95) |    Failed |
| ------------: | ---------------: | ----------------------: | ---------------: | --------: |
|           100 |               12 |               60–100 ms |       110–180 ms |        0% |
|           500 |               31 |              160–400 ms |            ~15 s |      0.1% |
|         1,000 |  ~30 (saturated) |                   30 s+ |         timeouts | 47% → 89% |

**Where it fails:** a single server process renders about **30 signed-in pages per second**
(each costs ~33 ms of CPU, measured with a CPU profile). Past ~300–500 active users the
process is fully busy, connections queue up, and requests time out. The database was not
the bottleneck: the static home page kept loading in milliseconds until the very end.

**What this means on Vercel:** Vercel runs more copies of the app automatically as traffic
grows, so 1,000 people at once is a capacity Vercel can provide. The real limit on the free
Hobby plan is its monthly allowance of **4 hours of CPU**, which at ~33 ms per page is about
**400,000 signed-in page views a month** (the home page is static and doesn't count).
When the allowance is used up, Vercel pauses the project until the month resets; it never
charges you.
