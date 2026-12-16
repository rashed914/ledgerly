import { Target } from "lucide-react";
import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import { BudgetMeter } from "@/components/features/budget-meter";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatMoney } from "@/lib/money";
import type { DashboardData } from "@/server/queries";

export function BudgetsSnapshot({
  budgets,
  currency,
}: {
  budgets: DashboardData["budgets"];
  currency: string;
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Budgets</CardTitle>
        <CardDescription>This month&apos;s spending against your limits.</CardDescription>
        <CardAction>
          <Link href="/budgets" className="text-sm font-medium text-primary hover:underline">
            Manage
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {budgets.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-8 text-center">
            <Target className="size-6 text-muted-foreground" aria-hidden="true" />
            <p className="max-w-56 text-sm text-muted-foreground">
              Set monthly limits to get warned before you overspend.
            </p>
            <Button size="sm" variant="outline" asChild>
              <Link href="/budgets">Create a budget</Link>
            </Button>
          </div>
        ) : (
          <ul className="space-y-4">
            {budgets.slice(0, 5).map((b) => (
              <li key={b.id} className="flex items-start gap-3">
                <CategoryIcon icon={b.icon} color={b.color} size="sm" className="mt-0.5" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{b.name}</span>
                    <span className="tabular shrink-0 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {formatMoney(b.spent, currency)}
                      </span>{" "}
                      / {formatMoney(b.budget, currency)}
                    </span>
                  </div>
                  <BudgetMeter spent={b.spent} budget={b.budget} projected={b.projected} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
