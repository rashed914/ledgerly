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
import { getLocale, getTranslations } from "next-intl/server";

import { InstallAppButton, InstallBanner } from "@/components/install-app";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { localizeCategoryName } from "@/i18n/category-names";
import { formatMoney, formatPercent } from "@/lib/money";

const FEATURES = [
  { key: "charts", icon: BarChart3 },
  { key: "budgets", icon: Target },
  { key: "alerts", icon: Sparkles },
  { key: "forecast", icon: CalendarClock },
  { key: "export", icon: Download },
  { key: "privacy", icon: LockKeyhole },
] as const;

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

async function ProductPreview() {
  const t = await getTranslations("landing.preview");
  const locale = await getLocale();
  const money = (units: number, whole = false) =>
    formatMoney(units * 1000, "USD", { locale, whole });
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
              [t("income"), money(5620)],
              [t("expenses"), money(3412.18)],
              [t("net"), formatMoney(2_207_820, "USD", { locale, signed: true })],
              [t("savingsRate"), formatPercent(0.39, 0, locale)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border p-3">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="tabular mt-1 text-lg font-semibold">{value}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border p-4 md:col-span-2">
            <p className="text-sm font-medium">{t("chartTitle")}</p>
            <div className="mt-4 flex h-36 items-end gap-1.5" dir="ltr">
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
            <p className="text-sm font-medium">{t("alertsTitle")}</p>
            <div className="flex gap-2 rounded-lg border border-status-warning/40 bg-status-warning/5 p-2.5">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-[#b97f00]" />
              <p className="text-xs">{t("alertSpike")}</p>
            </div>
            <div className="flex gap-2 rounded-lg border border-income/25 bg-income/5 p-2.5">
              <TrendingUp className="mt-0.5 size-3.5 shrink-0 text-income" />
              <p className="text-xs">{t("alertForecast", { amount: money(3940, true) })}</p>
            </div>
            <PreviewBar
              label={localizeCategoryName("Groceries", locale)}
              value={`${money(412, true)} / ${money(600, true)}`}
              width="68%"
              color="#0aac23"
            />
            <PreviewBar
              label={localizeCategoryName("Food & Dining", locale)}
              value={`${money(338, true)} / ${money(350, true)}`}
              width="96%"
              color="#fbb315"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function LandingPage() {
  const t = await getTranslations("landing");
  const tc = await getTranslations("common");
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/">
            <Logo />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <InstallAppButton className="max-md:hidden" />
            <LanguageSwitcher />
            <ThemeToggle />
            <Button variant="ghost" asChild className="max-sm:hidden">
              <Link href="/sign-in">{tc("signIn")}</Link>
            </Button>
            <Button asChild>
              <Link href="/sign-up">{tc("getStarted")}</Link>
            </Button>
          </nav>
        </div>
      </header>
      <InstallBanner />

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 pt-20 pb-16 text-center sm:pt-28">
          <p className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs">
            <Sparkles className="size-3.5 text-primary" /> {t("badge")}
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            {t.rich("title", {
              highlight: (chunks) => <span className="text-primary">{chunks}</span>,
            })}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-pretty text-muted-foreground">
            {t("intro")}
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild className="h-11 px-5">
              <Link href="/sign-up">
                {t("startFree")} <ArrowRight className="rtl:rotate-180" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="h-11 px-5">
              <Link href="/sign-in">{t("tryDemo")}</Link>
            </Button>
          </div>
        </section>

        <section className="px-6 pb-24">
          <ProductPreview />
        </section>

        <section className="border-t bg-card/50">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-semibold tracking-tight">{t("featuresTitle")}</h2>
              <p className="mt-4 text-muted-foreground">{t("featuresIntro")}</p>
            </div>
            <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.key} className="rounded-2xl border bg-card p-6 shadow-xs">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <f.icon className="size-5" />
                  </span>
                  <h3 className="mt-5 font-semibold">{t(`features.${f.key}.title`)}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {t(`features.${f.key}.body`)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-24">
          <div className="relative overflow-hidden rounded-3xl bg-primary px-8 py-16 text-center text-primary-foreground sm:px-16">
            <h2 className="text-3xl font-semibold tracking-tight text-balance">{t("ctaTitle")}</h2>
            <p className="mx-auto mt-4 max-w-xl text-primary-foreground/80">{t("ctaBody")}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button size="lg" variant="secondary" asChild className="h-11 px-5">
                <Link href="/sign-up">
                  {t("ctaButton")} <ArrowRight className="rtl:rotate-180" />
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
            <Moon className="size-3.5" /> {t("footer")}
          </p>
        </div>
      </footer>
    </div>
  );
}
