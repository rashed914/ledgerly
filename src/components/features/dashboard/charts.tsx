"use client";

import { useLocale, useTranslations } from "next-intl";
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatMonth, formatMonthShort } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

/* -------------------------------------------------------------------------- */
/*                         Income vs. expenses (12 mo)                         */
/* -------------------------------------------------------------------------- */

export function CashflowChart({
  data,
  currency,
}: {
  data: { month: string; income: number; expenses: number; net: number }[];
  currency: string;
}) {
  const t = useTranslations("charts");
  const locale = useLocale();
  const dir = locale === "ar" ? "rtl" : "ltr";
  const cashflowConfig = {
    income: { label: t("income"), color: "var(--income)" },
    expenses: { label: t("expenses"), color: "var(--expense)" },
  } satisfies ChartConfig;
  return (
    // Time runs left to right in both languages, as in most Arabic finance apps.
    <ChartContainer config={cashflowConfig} className="aspect-auto h-72 w-full" dir="ltr">
      <BarChart data={data} barGap={2} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={(m: string) => formatMonthShort(m, locale)}
        />
        <YAxis
          width={56}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => formatMoney(v, currency, { compact: true, locale })}
        />
        <ChartTooltip
          cursor={{ fillOpacity: 0.5 }}
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) =>
                formatMonth(String(payload?.[0]?.payload?.month ?? ""), "long", locale)
              }
              formatter={(value, name, item) => (
                <div className="flex w-full items-center justify-between gap-4" dir={dir}>
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <span
                      className="size-2.5 rounded-[3px]"
                      style={{ backgroundColor: item.color }}
                    />
                    {cashflowConfig[name as keyof typeof cashflowConfig]?.label}
                  </span>
                  <span className="tabular font-medium text-foreground">
                    {formatMoney(Number(value), currency, { locale })}
                  </span>
                </div>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="income" fill="var(--color-income)" radius={[4, 4, 0, 0]} maxBarSize={18} />
        <Bar
          dataKey="expenses"
          fill="var(--color-expenses)"
          radius={[4, 4, 0, 0]}
          maxBarSize={18}
        />
      </BarChart>
    </ChartContainer>
  );
}

/* -------------------------------------------------------------------------- */
/*                    Cumulative spending with month forecast                  */
/* -------------------------------------------------------------------------- */

export function SpendingTrendChart({
  data,
  currency,
}: {
  data: {
    day: number;
    actual: number | null;
    projected: number | null;
    typical: number | null;
  }[];
  currency: string;
}) {
  const t = useTranslations("charts");
  const locale = useLocale();
  const dir = locale === "ar" ? "rtl" : "ltr";
  const trendConfig = {
    actual: { label: t("spent"), color: "var(--income)" },
    projected: { label: t("forecast"), color: "var(--income)" },
    typical: { label: t("typical"), color: "var(--plot-muted)" },
  } satisfies ChartConfig;
  const hasTypical = data.some((d) => d.typical !== null);
  const hasProjection = data.some((d) => d.projected !== null);
  const legend = [
    { label: t("spent"), dash: undefined, color: "var(--income)" },
    ...(hasProjection ? [{ label: t("forecast"), dash: "5 3", color: "var(--income)" }] : []),
    ...(hasTypical ? [{ label: t("typical"), dash: "1.5 3", color: "var(--plot-muted)" }] : []),
  ];
  return (
    <div className="space-y-2">
      <ChartContainer config={trendConfig} className="aspect-auto h-64 w-full" dir="ltr">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="fill-actual" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-actual)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--color-actual)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval="preserveStartEnd"
            minTickGap={24}
          />
          <YAxis
            width={56}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => formatMoney(v, currency, { compact: true, locale })}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => t("day", { day: payload?.[0]?.payload?.day ?? "" })}
                formatter={(value, name, item) =>
                  value === null || value === undefined ? null : (
                    <div className="flex w-full items-center justify-between gap-4" dir={dir}>
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span
                          className="h-0.5 w-3 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {trendConfig[name as keyof typeof trendConfig]?.label}
                      </span>
                      <span className="tabular font-medium text-foreground">
                        {formatMoney(Number(value), currency, { locale })}
                      </span>
                    </div>
                  )
                }
              />
            }
          />
          {hasTypical ? (
            <Line
              dataKey="typical"
              type="monotone"
              stroke="var(--color-typical)"
              strokeWidth={2}
              strokeDasharray="2 4"
              dot={false}
              activeDot={false}
            />
          ) : null}
          <Area
            dataKey="actual"
            type="monotone"
            stroke="var(--color-actual)"
            strokeWidth={2}
            fill="url(#fill-actual)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
            connectNulls={false}
          />
          {hasProjection ? (
            <Line
              dataKey="projected"
              type="linear"
              stroke="var(--color-projected)"
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
            />
          ) : null}
        </ComposedChart>
      </ChartContainer>
      <ul className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
        {legend.map((item) => (
          <li key={item.label} className="flex items-center gap-1.5">
            <svg width="18" height="6" aria-hidden="true">
              <line
                x1="1"
                y1="3"
                x2="17"
                y2="3"
                stroke={item.color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={item.dash}
              />
            </svg>
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
