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

import { Card, CardContent } from "@/components/ui/card";
import { formatMoney, formatPercent } from "@/lib/money";
import type { DashboardData } from "@/server/queries";

function Delta({
  current,
  previous,
  goodWhenUp,
}: {
  current: number;
  previous: number;
  goodWhenUp: boolean;
}) {
  if (previous === 0) {
    return <span className="text-xs text-muted-foreground">No data last month</span>;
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
        {formatPercent(Math.abs(change))}
      </span>
      <span>vs. last month</span>
    </span>
  );
}

export function KpiCards({ kpis, currency }: { kpis: DashboardData["kpis"]; currency: string }) {
  const items = [
    {
      label: "Income",
      value: formatMoney(kpis.income, currency),
      icon: TrendingUp,
      delta: <Delta current={kpis.income} previous={kpis.previousIncome} goodWhenUp />,
    },
    {
      label: "Expenses",
      value: formatMoney(kpis.expenses, currency),
      icon: TrendingDown,
      delta: <Delta current={kpis.expenses} previous={kpis.previousExpenses} goodWhenUp={false} />,
    },
    {
      label: "Net cash flow",
      value: formatMoney(kpis.net, currency, { signed: true }),
      icon: Wallet,
      valueClass: kpis.net < 0 ? "text-negative" : undefined,
      delta: <Delta current={kpis.net} previous={kpis.previousNet} goodWhenUp />,
    },
    {
      label: "Savings rate",
      value: kpis.savingsRate === null ? "—" : formatPercent(kpis.savingsRate),
      icon: PiggyBank,
      valueClass: kpis.savingsRate !== null && kpis.savingsRate < 0 ? "text-negative" : undefined,
      delta: (
        <span className="text-xs text-muted-foreground">
          {kpis.savingsRate === null ? "No income recorded yet" : "Share of income kept"}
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
