import type { Metadata } from "next";
import { Suspense } from "react";

import { CategoryIcon } from "@/components/category-icon";
import { BudgetMeter } from "@/components/features/budget-meter";
import { BudgetDialog } from "@/components/features/budgets/budget-dialog";
import { MonthSwitcher } from "@/components/month-switcher";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toDateKey, toMonthKey } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";
import { getMonthParam } from "@/lib/search-params";
import { getBudgetOverview } from "@/server/queries";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Budgets" };

export default function BudgetsPage({ searchParams }: PageProps<"/budgets">) {
  return (
    <Suspense fallback={<BudgetsSkeleton />}>
      <Budgets searchParams={searchParams} />
    </Suspense>
  );
}

async function Budgets({ searchParams }: { searchParams: PageProps<"/budgets">["searchParams"] }) {
  const user = await requireUser();
  const params = await searchParams;
  const now = new Date();
  const currentMonth = toMonthKey(now);
  const month = getMonthParam(params, currentMonth);
  const data = await getBudgetOverview({ userId: user.id, month, today: toDateKey(now) });
  const { totals, progress } = data;
  const inProgress = progress.elapsedDays < progress.totalDays;
  const budgeted = data.rows.filter((r) => r.budget !== null);
  const unbudgeted = data.rows.filter((r) => r.budget === null);
  const remaining = totals.budget - totals.spent;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Budgets"
        description="Monthly limits per category, with a forecast of where each one will land."
        actions={<MonthSwitcher month={month} currentMonth={currentMonth} pathname="/budgets" />}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total budgeted",
            value: formatMoney(totals.budget, user.currency),
            hint: `${budgeted.length} categories`,
          },
          {
            label: "Spent",
            value: formatMoney(totals.spent, user.currency),
            hint:
              totals.budget > 0
                ? `${formatPercent(totals.spent / totals.budget)} used · ${remaining >= 0 ? `${formatMoney(remaining, user.currency)} left` : `${formatMoney(-remaining, user.currency)} over`}`
                : "No budgets yet",
          },
          {
            label: inProgress ? "Projected month-end" : "Final",
            value: formatMoney(inProgress ? totals.projected : totals.spent, user.currency),
            hint: inProgress
              ? `${progress.totalDays - progress.elapsedDays} days remaining`
              : "Month complete",
            negative:
              totals.budget > 0 && (inProgress ? totals.projected : totals.spent) > totals.budget,
          },
        ].map((s) => (
          <Card key={s.label} className="gap-0">
            <CardContent className="space-y-1">
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <p
                className={`tabular text-2xl font-semibold tracking-tight ${s.negative ? "text-negative" : ""}`}
              >
                {s.value}
              </p>
              <p className="text-xs text-muted-foreground">{s.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your budgets</CardTitle>
          <CardDescription>
            The faint bar shows where each category is projected to finish this month.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {budgeted.length === 0 ? (
            <p className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
              No budgets yet. Pick a category below and set a monthly limit.
            </p>
          ) : (
            <ul className="divide-y">
              {budgeted.map((row) => (
                <li
                  key={row.category.id}
                  className="grid gap-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,14rem)_1fr_auto] sm:items-center sm:gap-6"
                >
                  <div className="flex items-center gap-3">
                    <CategoryIcon icon={row.category.icon} color={row.category.color} />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{row.category.name}</p>
                      <p className="tabular text-xs text-muted-foreground">
                        {formatMoney(row.budget!, user.currency)} / month
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="tabular flex justify-between text-xs text-muted-foreground">
                      <span>
                        <span className="font-medium text-foreground">
                          {formatMoney(row.spent, user.currency)}
                        </span>{" "}
                        spent
                      </span>
                      {inProgress ? (
                        <span>Projected {formatMoney(row.projected, user.currency)}</span>
                      ) : null}
                    </div>
                    <BudgetMeter
                      spent={row.spent}
                      budget={row.budget!}
                      projected={inProgress ? row.projected : undefined}
                      showProjection={inProgress}
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <span className="tabular text-sm text-muted-foreground">
                      {row.spent <= row.budget!
                        ? `${formatMoney(row.budget! - row.spent, user.currency)} left`
                        : `${formatMoney(row.spent - row.budget!, user.currency)} over`}
                    </span>
                    <BudgetDialog
                      categoryId={row.category.id}
                      categoryName={row.category.name}
                      currency={user.currency}
                      current={row.budget}
                      average={row.average}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {unbudgeted.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Categories without a budget</CardTitle>
            <CardDescription>Add a limit to get alerts before you overspend.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {unbudgeted.map((row) => (
                <li key={row.category.id} className="flex items-center gap-3 rounded-lg border p-3">
                  <CategoryIcon icon={row.category.icon} color={row.category.color} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{row.category.name}</p>
                    <p className="tabular truncate text-xs text-muted-foreground">
                      {formatMoney(row.spent, user.currency)} this month
                      {row.average !== null
                        ? ` · avg ${formatMoney(row.average, user.currency, { compact: true })}`
                        : ""}
                    </p>
                  </div>
                  <BudgetDialog
                    categoryId={row.category.id}
                    categoryName={row.category.name}
                    currency={user.currency}
                    current={null}
                    average={row.average}
                  />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function BudgetsSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-12 w-80" />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
