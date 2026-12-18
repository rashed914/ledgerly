"use client";

import { useLocale } from "next-intl";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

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

export function CategoryTrendChart({
  data,
  series,
  currency,
}: {
  data: Record<string, number | string>[];
  series: { key: string; name: string; color: string }[];
  currency: string;
}) {
  const locale = useLocale();
  const config = Object.fromEntries(
    series.map((s) => [s.key, { label: s.name, color: s.color }]),
  ) satisfies ChartConfig;

  return (
    <ChartContainer config={config} className="aspect-auto h-80 w-full" dir="ltr">
      <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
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
                <div
                  className="flex w-full items-center justify-between gap-4"
                  dir={locale === "ar" ? "rtl" : "ltr"}
                >
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <span
                      className="size-2.5 rounded-[3px]"
                      style={{ backgroundColor: item.color }}
                    />
                    {config[String(name)]?.label}
                  </span>
                  <span className="tabular font-medium text-foreground">
                    {formatMoney(Number(value), currency, { locale })}
                  </span>
                </div>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent className="flex-wrap" />} />
        {series.map((s, i) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            stackId="spend"
            fill={`var(--color-${s.key})`}
            stroke="var(--card)"
            strokeWidth={1}
            maxBarSize={36}
            radius={i === series.length - 1 ? [4, 4, 0, 0] : 0}
          />
        ))}
      </BarChart>
    </ChartContainer>
  );
}
