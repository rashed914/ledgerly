import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarClock,
  Download,
  LockKeyhole,
  Moon,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: BarChart3,
    title: "Monthly charts & breakdowns",
    body: "See income versus expenses for the last 12 months and exactly which categories your money flows into.",
  },
  {
    icon: Target,
    title: "Budgets that look ahead",
    body: "Set a monthly limit per category. Progress bars show what you've spent and where you're projected to land.",
  },
  {
    icon: Sparkles,
    title: "Anomaly alerts",
    body: "“You spent 60% more on Food this month.” Spending spikes, unusual purchases and budget risks surface automatically.",
  },
  {
    icon: CalendarClock,
    title: "Spending forecast",
    body: "A month-end projection that blends your current pace with your history, plus a trend-based forecast for next month.",
  },
  {
    icon: Download,
    title: "Search, filter & export",
    body: "Find any transaction in seconds and export filtered results to CSV for your spreadsheet or accountant.",
  },
  {
    icon: LockKeyhole,
    title: "Private by design",
    body: "Your data stays in your own database. Secure sessions, hashed passwords and per-user data isolation.",
  },
];

function PreviewBar({
  label,
  value,
  width,
  color,
}: {
  label: string;
  value: string;
  width: string;
  color: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="tabular text-muted-foreground">{value}</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted">
        <div className="h-full rounded-full" style={{ width, backgroundColor: color }} />
      </div>
    </div>
  );
}

function ProductPreview() {
  const bars = [62, 70, 58, 74, 66, 80, 71, 64, 77, 69, 73, 88];
  return (
    <div className="relative mx-auto w-full max-w-5xl" aria-hidden="true">
      <div className="absolute -inset-x-10 -top-10 -bottom-4 -z-10 rounded-[3rem] bg-primary/10 blur-3xl" />
      <div className="overflow-hidden rounded-2xl border bg-card shadow-2xl shadow-primary/10">
        <div className="flex items-center gap-1.5 border-b bg-muted/50 px-4 py-3">
          <span className="size-2.5 rounded-full bg-[#ec4647]/70" />
          <span className="size-2.5 rounded-full bg-[#f2a600]/70" />
          <span className="size-2.5 rounded-full bg-[#0aac23]/70" />
        </div>
        <div className="grid gap-4 p-4 sm:p-6 md:grid-cols-3">
          <div className="grid grid-cols-2 gap-3 md:col-span-3 md:grid-cols-4">
            {[
              ["Income", "$5,620.00"],
              ["Expenses", "$3,412.18"],
              ["Net cash flow", "+$2,207.82"],
              ["Savings rate", "39%"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border p-3">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="tabular mt-1 text-lg font-semibold">{value}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border p-4 md:col-span-2">
            <p className="text-sm font-medium">Income vs. expenses</p>
            <div className="mt-4 flex h-36 items-end gap-1.5">
              {bars.map((h, i) => (
                <div key={i} className="flex flex-1 items-end gap-0.5">
                  <div
                    className="flex-1 rounded-t-[3px] bg-income"
                    style={{ height: `${h + 8}%` }}
                  />
                  <div
                    className="flex-1 rounded-t-[3px] bg-expense"
                    style={{ height: `${h - 8}%` }}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-3 rounded-xl border p-4">
            <p className="text-sm font-medium">Smart alerts</p>
            <div className="flex gap-2 rounded-lg border border-status-warning/40 bg-status-warning/5 p-2.5">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-[#b97f00]" />
              <p className="text-xs">You spent 60% more on Food &amp; Dining this month.</p>
            </div>
            <div className="flex gap-2 rounded-lg border border-income/25 bg-income/5 p-2.5">
              <TrendingUp className="mt-0.5 size-3.5 shrink-0 text-income" />
              <p className="text-xs">Projected month-end spend: $3,940.</p>
            </div>
            <PreviewBar label="Groceries" value="$412 / $600" width="68%" color="#0aac23" />
            <PreviewBar label="Food & Dining" value="$338 / $350" width="96%" color="#fbb315" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/">
            <Logo />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <Button variant="ghost" asChild>
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/sign-up">Get started</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 pt-20 pb-16 text-center sm:pt-28">
          <p className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs">
            <Sparkles className="size-3.5 text-primary" /> Forecasts and anomaly alerts built in
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            Personal finance that tells you <span className="text-primary">what&apos;s next.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-pretty text-muted-foreground">
            Log income and expenses, set budgets, and see clear monthly charts. Ledgerly warns you
            about unusual spending and forecasts where your month will land — while there&apos;s
            still time to act.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild className="h-11 px-5">
              <Link href="/sign-up">
                Start tracking free <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="h-11 px-5">
              <Link href="/sign-in">Try the demo</Link>
            </Button>
          </div>
        </section>

        <section className="px-6 pb-24">
          <ProductPreview />
        </section>

        <section className="border-t bg-card/50">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-semibold tracking-tight">
                Everything you need. Nothing you don&apos;t.
              </h2>
              <p className="mt-4 text-muted-foreground">
                A focused toolkit for understanding your money, designed to be fast, clear and calm.
              </p>
            </div>
            <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <div key={f.title} className="rounded-2xl border bg-card p-6 shadow-xs">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <f.icon className="size-5" />
                  </span>
                  <h3 className="mt-5 font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-24">
          <div className="relative overflow-hidden rounded-3xl bg-primary px-8 py-16 text-center text-primary-foreground sm:px-16">
            <h2 className="text-3xl font-semibold tracking-tight text-balance">
              Take control of this month&apos;s money.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-primary-foreground/80">
              Create an account in seconds, or load six months of sample data to see every feature
              in action.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button size="lg" variant="secondary" asChild className="h-11 px-5">
                <Link href="/sign-up">
                  Create your free account <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground sm:flex-row">
          <Logo className="[&_svg]:size-6 [&>span]:text-base" />
          <p className="flex items-center gap-1.5">
            <Moon className="size-3.5" /> Light &amp; dark themes · Built with Next.js, Drizzle and
            Better Auth
          </p>
        </div>
      </footer>
    </div>
  );
}
