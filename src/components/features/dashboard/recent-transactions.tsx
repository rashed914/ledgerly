import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { DashboardData } from "@/server/queries";

export function RecentTransactions({
  items,
  currency,
}: {
  items: DashboardData["recent"];
  currency: string;
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
        <CardDescription>Latest transactions this month.</CardDescription>
        <CardAction>
          <Link href="/transactions" className="text-sm font-medium text-primary hover:underline">
            View all
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
            No transactions this month yet.
          </p>
        ) : (
          <ul className="-my-2 divide-y">
            {items.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <CategoryIcon icon={t.category?.icon} color={t.category?.color} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.description}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {t.category?.name ?? "Uncategorized"} · {formatDate(t.date)}
                  </p>
                </div>
                <span
                  className={`tabular text-sm font-medium ${t.type === "income" ? "text-positive" : ""}`}
                >
                  {formatMoney(t.type === "income" ? t.amount : -t.amount, currency, {
                    signed: true,
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
