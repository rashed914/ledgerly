import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney, formatPercent } from "@/lib/money";
import type { DashboardData } from "@/server/queries";

export function CategoryBreakdown({
  items,
  total,
  currency,
  month,
}: {
  items: DashboardData["categoryBreakdown"];
  total: number;
  currency: string;
  month: string;
}) {
  const max = items[0]?.amount ?? 0;
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Spending by category</CardTitle>
        <CardDescription>
          {items.length > 0
            ? `${formatMoney(total, currency)} across ${items.length} categories`
            : "No expenses this month"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
            Expenses you add will be broken down here.
          </p>
        ) : (
          <>
            {/* Composition strip */}
            <div
              className="mb-5 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full"
              aria-hidden="true"
            >
              {items.map((item) => (
                <div
                  key={item.categoryId ?? "none"}
                  className="h-full first:rounded-l-full last:rounded-r-full"
                  style={{ width: `${item.share * 100}%`, backgroundColor: item.color }}
                />
              ))}
            </div>
            <ul className="space-y-3.5">
              {items.slice(0, 7).map((item) => (
                <li key={item.categoryId ?? "none"}>
                  <Link
                    href={`/transactions?type=expense${item.categoryId ? `&category=${item.categoryId}` : ""}&month=${month}`}
                    className="group flex items-center gap-3 rounded-md outline-offset-4"
                  >
                    <CategoryIcon icon={item.icon} color={item.color} />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="truncate font-medium group-hover:underline">
                          {item.name}
                        </span>
                        <span className="tabular shrink-0">
                          {formatMoney(item.amount, currency)}
                          <span className="ml-1.5 text-xs text-muted-foreground">
                            {formatPercent(item.share)}
                          </span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${max > 0 ? (item.amount / max) * 100 : 0}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            {items.length > 7 ? (
              <p className="mt-4 text-xs text-muted-foreground">
                + {items.length - 7} more categories totaling{" "}
                {formatMoney(
                  items.slice(7).reduce((s, i) => s + i.amount, 0),
                  currency,
                )}
              </p>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
