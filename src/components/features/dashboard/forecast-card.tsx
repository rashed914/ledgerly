import { CalendarClock } from "lucide-react";
import { cn } from "cn";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMonth } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";
import type { DashboardData } from "@/server/queries";

import { SpendingTrendChart } from "./charts";

export function ForecastCard({ data, currency }: { data: DashboardData; currency: string }) {
  const { forecast, progress, cumulative } = data;
  const inProgress = progress.elapsedDays < progress.totalDays;
  const vsTypical =
    forecast.historicalMonthlyAverage && forecast.historicalMonthlyAverage > 0
      ? forecast.projected / forecast.historicalMonthlyAverage - 1
      : null;
  const runningHot = vsTypical !== null && vsTypical > 0.1;

  const stats = [
    {
      label: inProgress ? "Spent so far" : "Total spent",
      value: formatMoney(forecast.spentToDate, currency),
      hint: inProgress ? `Day ${progress.elapsedDays} of ${progress.totalDays}` : "Month complete",
    },
    {
      label: inProgress ? "Projected total" : "Month total",
      value: formatMoney(forecast.projected, currency, { whole: true }),
      hint: inProgress
        ? `Likely ${formatMoney(forecast.low, currency, { compact: true })}–${formatMoney(forecast.high, currency, { compact: true })}`
        : vsTypical === null
          ? "—"
          : `${vsTypical >= 0 ? "+" : "−"}${formatPercent(Math.abs(vsTypical))} vs. typical`,
      emphasis: runningHot,
    },
    {
      label: `Forecast · ${formatMonth(forecast.nextMonthKey, "short")}`,
      value:
        forecast.nextMonth === null
          ? "—"
          : formatMoney(forecast.nextMonth, currency, { whole: true }),
      hint: "Based on your trend",
    },
  ];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="size-4 text-primary" aria-hidden="true" />
          Spending forecast
        </CardTitle>
        <CardDescription>
          {inProgress
            ? vsTypical === null
              ? "Where this month is heading at your current pace."
              : `On pace for ${formatPercent(Math.abs(vsTypical))} ${vsTypical >= 0 ? "more" : "less"} than a typical month.`
            : "How this month played out against your typical month."}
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
        <p className="text-xs text-muted-foreground">
          Cumulative spending this month. The forecast follows your usual within-month pattern,
          adjusted for how this month is running.
        </p>
      </CardContent>
    </Card>
  );
}
