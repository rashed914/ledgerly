// The same scenario as loadtest/k6.js, for machines without k6: up to 1,000
// virtual users, run with plain Node.js. Prints latency and errors per stage.
//   node loadtest/run.mjs http://localhost:3001 [users=50] [peak=1000]
import http from "node:http";

const [base = "http://localhost:3001", usersArg = "50", peakArg = "1000"] = process.argv.slice(2);
const USERS = Number(usersArg);
const PEAK = Number(peakArg);
const PASSWORD = "load-test-password-123";
const TIMEOUT_MS = 30_000;
const agent = new http.Agent({ keepAlive: true, maxSockets: Infinity });

const STAGES = [
  { name: "warm-up → 100 users", seconds: 30, target: PEAK / 10 },
  { name: "ramp → 500 users", seconds: 60, target: PEAK / 2 },
  { name: "ramp → 1,000 users", seconds: 60, target: PEAK },
  { name: "hold at 1,000 users", seconds: 90, target: PEAK },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const think = (min, max) => sleep((min + Math.random() * (max - min)) * 1000);

function request(method, path, { cookies, body } = {}) {
  const url = new URL(path, base);
  const started = performance.now();
  return new Promise((resolve) => {
    const req = http.request(
      url,
      {
        method,
        agent,
        timeout: TIMEOUT_MS,
        headers: {
          ...(cookies?.size
            ? { Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; ") }
            : {}),
          ...(body ? { "Content-Type": "application/json", Origin: base } : {}),
        },
      },
      (res) => {
        res.resume();
        res.on("end", () => {
          for (const header of res.headers["set-cookie"] ?? []) {
            const [pair] = header.split(";");
            const eq = pair.indexOf("=");
            const name = pair.slice(0, eq);
            const value = pair.slice(eq + 1);
            if (!cookies) continue;
            if (value && !/max-age=0/i.test(header)) cookies.set(name, value);
            else cookies.delete(name);
          }
          resolve({ status: res.statusCode, ms: performance.now() - started });
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", (e) =>
      resolve({
        status: e.message === "timeout" ? "timeout" : e.code || "error",
        ms: performance.now() - started,
      }),
    );
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ---- results -------------------------------------------------------------
let stage = "setup";
let activeVUs = 0;
const results = []; // { stage, page, status, ms }
const record = (page, r) => results.push({ stage, page, status: r.status, ms: r.ms });

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

function report(rows, label) {
  const pages = [...new Set(rows.map((r) => r.page))];
  const table = {};
  for (const page of pages) {
    const subset = rows.filter((r) => r.page === page);
    const ms = subset.map((r) => r.ms).sort((a, b) => a - b);
    const failed = subset.filter((r) => r.status !== 200).length;
    table[page] = {
      requests: subset.length,
      "p50 ms": Math.round(percentile(ms, 50)),
      "p95 ms": Math.round(percentile(ms, 95)),
      "p99 ms": Math.round(percentile(ms, 99)),
      "failed %": +((failed / subset.length) * 100).toFixed(2),
    };
  }
  console.log(`\n${label}`);
  console.table(table);
}

// ---- setup: sign every test user in once ----------------------------------
const sessions = [];
for (let i = 1; i <= USERS; i++) {
  const cookies = new Map();
  const r = await request("POST", "/api/auth/sign-in/email", {
    cookies,
    body: { email: `load-${i}@loadtest.local`, password: PASSWORD },
  });
  if (r.status !== 200) throw new Error(`Sign-in failed for user ${i}: ${r.status}`);
  sessions.push(cookies);
}
console.log(`Signed in ${USERS} test users. Starting ${PEAK} virtual users...`);

// ---- virtual users --------------------------------------------------------
let running = true;
async function virtualUser(id) {
  activeVUs++;
  const visitor = id % 5 === 0;
  const cookies = new Map(sessions[id % sessions.length]);
  while (running && id < targetVUs) {
    if (visitor) {
      record("home", await request("GET", "/"));
      await think(2, 5);
      record("sign-in", await request("GET", "/sign-in"));
      await think(5, 10);
      continue;
    }
    record("dashboard", await request("GET", "/dashboard", { cookies }));
    await think(2, 6);
    record(
      "transactions",
      await request("GET", `/transactions?page=${1 + Math.floor(Math.random() * 3)}`, { cookies }),
    );
    await think(2, 6);
    record("budgets", await request("GET", "/budgets", { cookies }));
    await think(2, 6);
    record("reports", await request("GET", "/reports", { cookies }));
    await think(2, 6);
    if (Math.random() < 0.05)
      record("export", await request("GET", "/api/export?month=all", { cookies }));
    await think(3, 8);
  }
  activeVUs--;
}

let targetVUs = 0;
let started = 0;

for (const s of STAGES) {
  stage = s.name;
  const from = targetVUs;
  const steps = s.seconds;
  for (let t = 1; t <= steps; t++) {
    targetVUs = Math.round(from + ((s.target - from) * t) / steps);
    while (started < targetVUs) void virtualUser(started++);
    await sleep(1000);
  }
  const rows = results.filter((r) => r.stage === s.name);
  const failed = rows.filter((r) => r.status !== 200).length;
  console.log(
    `${s.name.padEnd(22)} ${rows.length} requests, ${((failed / Math.max(rows.length, 1)) * 100).toFixed(1)}% failed, ${activeVUs} users active`,
  );
}
running = false;
targetVUs = 0;
await sleep(2000);

for (const s of STAGES)
  report(
    results.filter((r) => r.stage === s.name),
    `Stage: ${s.name}`,
  );
const statuses = {};
for (const r of results) if (r.status !== 200) statuses[r.status] = (statuses[r.status] ?? 0) + 1;
console.log("\nFailures by type:", Object.keys(statuses).length ? statuses : "none");
process.exit(0);
