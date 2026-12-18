import {
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { cn } from "cn";
import { getLocale, getTranslations } from "next-intl/server";

import { Card, CardContent } from "@/components/ui/card";
import { formatMoney, formatPercent } from "@/lib/money";
import type { DashboardData } from "@/server/queries";

type KpiT = Awaited<ReturnType<typeof getTranslations<"dashboard.kpi">>>;

function Delta({
  current,
  previous,
  goodWhenUp,
  t,
  locale,
}: {
  current: number;
  previous: number;
  goodWhenUp: boolean;
  t: KpiT;
  locale: string;
}) {
  if (previous === 0) {
    return <span className="text-xs text-muted-foreground">{t("noLastMonth")}</span>;
  }
  const change = (current - previous) / Math.abs(previous);
  const flat = Math.abs(change) < 0.005;
  const up = change > 0;
  const good = flat ? null : up === goodWhenUp;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="flex items-center gap-1 text-xs text-muted-foreground">
      <span
        className={cn(
          "tabular inline-flex items-center gap-0.5 rounded-md px-1 py-0.5 font-medium",
          good === true && "bg-positive/10 text-positive",
          good === false && "bg-negative/10 text-negative",
          good === null && "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-3" aria-hidden="true" />
        {formatPercent(Math.abs(change), 0, locale)}
      </span>
      <span>{t("vsLastMonth")}</span>
    </span>
  );
}

export async function KpiCards({
  kpis,
  currency,
}: {
  kpis: DashboardData["kpis"];
  currency: string;
}) {
  const t = await getTranslations("dashboard.kpi");
  const locale = await getLocale();
  const d = { t, locale };
  const items = [
    {
      label: t("income"),
      value: formatMoney(kpis.income, currency, { locale }),
      icon: TrendingUp,
      delta: <Delta current={kpis.income} previous={kpis.previousIncome} goodWhenUp {...d} />,
    },
    {
      label: t("expenses"),
      value: formatMoney(kpis.expenses, currency, { locale }),
      icon: TrendingDown,
      delta: (
        <Delta current={kpis.expenses} previous={kpis.previousExpenses} goodWhenUp={false} {...d} />
      ),
    },
    {
      label: t("net"),
      value: formatMoney(kpis.net, currency, { signed: true, locale }),
      icon: Wallet,
      valueClass: kpis.net < 0 ? "text-negative" : undefined,
      delta: <Delta current={kpis.net} previous={kpis.previousNet} goodWhenUp {...d} />,
    },
    {
      label: t("savingsRate"),
      value: kpis.savingsRate === null ? "—" : formatPercent(kpis.savingsRate, 0, locale),
      icon: PiggyBank,
      valueClass: kpis.savingsRate !== null && kpis.savingsRate < 0 ? "text-negative" : undefined,
      delta: (
        <span className="text-xs text-muted-foreground">
          {kpis.savingsRate === null ? t("noIncome") : t("shareKept")}
        </span>
      ),
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="gap-0">
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{item.label}</span>
              <item.icon className="size-4" aria-hidden="true" />
            </div>
            <p className={cn("tabular text-2xl font-semibold tracking-tight", item.valueClass)}>
              {item.value}
            </p>
            {item.delta}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
