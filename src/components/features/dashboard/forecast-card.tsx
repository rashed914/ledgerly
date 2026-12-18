import { CalendarClock } from "lucide-react";
import { cn } from "cn";
import { getLocale, getTranslations } from "next-intl/server";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMonth } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";
import type { DashboardData } from "@/server/queries";

import { SpendingTrendChart } from "./charts";

export async function ForecastCard({ data, currency }: { data: DashboardData; currency: string }) {
  const t = await getTranslations("dashboard.forecast");
  const locale = await getLocale();
  const { forecast, progress, cumulative } = data;
  const inProgress = progress.elapsedDays < progress.totalDays;
  const vsTypical =
    forecast.historicalMonthlyAverage && forecast.historicalMonthlyAverage > 0
      ? forecast.projected / forecast.historicalMonthlyAverage - 1
      : null;
  const runningHot = vsTypical !== null && vsTypical > 0.1;

  const stats = [
    {
      label: inProgress ? t("spentSoFar") : t("totalSpent"),
      value: formatMoney(forecast.spentToDate, currency, { locale }),
      hint: inProgress
        ? t("dayOf", { day: progress.elapsedDays, days: progress.totalDays })
        : t("monthComplete"),
    },
    {
      label: inProgress ? t("projected") : t("monthTotal"),
      value: formatMoney(forecast.projected, currency, { whole: true, locale }),
      hint: inProgress
        ? t("likely", {
            low: formatMoney(forecast.low, currency, { compact: true, locale }),
            high: formatMoney(forecast.high, currency, { compact: true, locale }),
          })
        : vsTypical === null
          ? "—"
          : t("vsTypical", {
              change: `${vsTypical >= 0 ? "+" : "−"}${formatPercent(Math.abs(vsTypical), 0, locale)}`,
            }),
      emphasis: runningHot,
    },
    {
      label: t("nextMonth", { month: formatMonth(forecast.nextMonthKey, "short", locale) }),
      value:
        forecast.nextMonth === null
          ? "—"
          : formatMoney(forecast.nextMonth, currency, { whole: true, locale }),
      hint: t("trend"),
    },
  ];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="size-4 text-primary" aria-hidden="true" />
          {t("title")}
        </CardTitle>
        <CardDescription>
          {inProgress
            ? vsTypical === null
              ? t("heading")
              : t("pace", {
                  percent: formatPercent(Math.abs(vsTypical), 0, locale),
                  direction: vsTypical >= 0 ? "more" : "less",
                })
            : t("complete")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label} className="@container min-w-0 space-y-0.5">
              <dt className="truncate text-xs text-muted-foreground">{s.label}</dt>
              <dd
                title={s.value}
                className={cn(
                  // Scales down in narrow columns so long amounts stay readable.
                  "tabular truncate text-[length:clamp(0.875rem,12.5cqi,1.125rem)] font-semibold",
                  s.emphasis && "text-negative",
                )}
              >
                {s.value}
              </dd>
              <dd className="truncate text-xs text-muted-foreground">{s.hint}</dd>
            </div>
          ))}
        </dl>
        <SpendingTrendChart data={cumulative} currency={currency} />
        <p className="text-xs text-muted-foreground">{t("chartNote")}</p>
      </CardContent>
    </Card>
  );
}
