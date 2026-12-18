// Load test: up to 1,000 virtual users browsing Ledgerly at the same time.
// Run it against a local production build, never the live site (it would use
// up the free plans' monthly allowances). See loadtest/README.md.
//
//   k6 run -e BASE_URL=http://localhost:3001 -e USERS=50 loadtest/k6.js
import http from "k6/http";
import { check, group, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

const BASE = __ENV.BASE_URL || "http://localhost:3001";
const USERS = Number(__ENV.USERS || 50);
const PEAK = Number(__ENV.PEAK_VUS || 1000);
const PASSWORD = "load-test-password-123";

const pageTime = new Trend("page_duration", true);
const errors = new Rate("page_errors");

export const options = {
  scenarios: {
    browse: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "1m", target: PEAK / 10 }, // warm up: 100 users
        { duration: "2m", target: PEAK / 2 }, //  500 users
        { duration: "2m", target: PEAK }, //    1,000 users
        { duration: "2m", target: PEAK }, //    hold at 1,000
        { duration: "30s", target: 0 },
      ],
      gracefulRampDown: "30s",
    },
  },
  thresholds: {
    page_errors: ["rate<0.01"], // under 1% failed pages
    "page_duration{page:dashboard}": ["p(95)<3000"],
    "page_duration{page:home}": ["p(95)<1000"],
  },
  setupTimeout: "5m",
};

/** Signs every test user in once and returns their cookies. */
export function setup() {
  const sessions = [];
  for (let i = 1; i <= USERS; i++) {
    const res = http.post(
      `${BASE}/api/auth/sign-in/email`,
      JSON.stringify({ email: `load-${i}@loadtest.local`, password: PASSWORD }),
      { headers: { "Content-Type": "application/json", Origin: BASE } },
    );
    if (res.status !== 200) throw new Error(`Sign-in failed for user ${i}: ${res.status}`);
    const cookies = {};
    for (const [name, values] of Object.entries(res.cookies)) cookies[name] = values[0].value;
    sessions.push(cookies);
  }
  return { sessions };
}

function visit(page, path, params = {}) {
  const res = http.get(`${BASE}${path}`, { tags: { page }, redirects: 0, ...params });
  pageTime.add(res.timings.duration, { page });
  const ok = check(res, { [`${page} 200`]: (r) => r.status === 200 });
  errors.add(!ok, { page });
  return res;
}

export default function browse({ sessions }) {
  // 1 in 5 visitors are signed out and only look at the home page.
  if (__VU % 5 === 0) {
    group("visitor", () => {
      visit("home", "/", { jar: new http.CookieJar() });
      sleep(2 + Math.random() * 3);
      visit("sign-in", "/sign-in", { jar: new http.CookieJar() });
    });
    sleep(5 + Math.random() * 5);
    return;
  }

  // Everyone else is a signed-in user going through the app.
  if (__ITER === 0) {
    const cookies = sessions[__VU % sessions.length];
    const jar = http.cookieJar();
    for (const [name, value] of Object.entries(cookies)) jar.set(BASE, name, value);
  }
  group("user", () => {
    visit("dashboard", "/dashboard");
    sleep(2 + Math.random() * 4);
    visit("transactions", `/transactions?page=${1 + Math.floor(Math.random() * 3)}`);
    sleep(2 + Math.random() * 4);
    visit("budgets", "/budgets");
    sleep(2 + Math.random() * 4);
    visit("reports", "/reports");
    sleep(2 + Math.random() * 4);
    if (Math.random() < 0.05) visit("export", "/api/export?month=all");
  });
  sleep(3 + Math.random() * 5);
}
