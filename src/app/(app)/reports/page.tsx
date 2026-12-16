import type { Metadata } from "next";
import { Suspense } from "react";

import { CategoryIcon } from "@/components/category-icon";
import { InsightList } from "@/components/features/dashboard/insights-panel";
import { CategoryTrendChart } from "@/components/features/reports/category-trend-chart";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatMonth, toDateKey, toMonthKey } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";
import { getDashboardData, getYearReport } from "@/server/queries";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-12 w-80" />
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      }
    >
      <Reports />
    </Suspense>
  );
}

async function Reports() {
  const user = await requireUser();
  const now = new Date();
  const month = toMonthKey(now);
  const [report, dashboard] = await Promise.all([
    getYearReport({ userId: user.id, endMonth: month }),
    getDashboardData({ userId: user.id, month, today: toDateKey(now), currency: user.currency }),
  ]);
  const money = (v: number, signed = false) => formatMoney(v, user.currency, { signed });
  const totalSavingsRate =
    report.totals.income > 0 ? report.totals.net / report.totals.income : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description={`${formatMonth(report.startMonth)} – ${formatMonth(report.endMonth)}`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total income", value: money(report.totals.income) },
          { label: "Total expenses", value: money(report.totals.expenses) },
          {
            label: "Net saved",
            value: money(report.totals.net, true),
            negative: report.totals.net < 0,
          },
          {
            label: "Savings rate",
            value: totalSavingsRate === null ? "—" : formatPercent(totalSavingsRate),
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
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Spending by category over time</CardTitle>
          <CardDescription>
            Monthly expenses for your top categories; the rest are grouped as “Other”.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {report.series.length === 0 ? (
            <p className="rounded-lg border border-dashed py-16 text-center text-sm text-muted-foreground">
              No expenses recorded in the last 12 months.
            </p>
          ) : (
            <CategoryTrendChart
              data={report.stacked}
              series={report.series}
              currency={user.currency}
            />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader>
            <CardTitle>Monthly summary</CardTitle>
            <CardDescription>Income, expenses and savings month by month.</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Month</TableHead>
                  <TableHead className="text-right">Income</TableHead>
                  <TableHead className="text-right">Expenses</TableHead>
                  <TableHead className="text-right">Net</TableHead>
                  <TableHead className="pr-4 text-right">Saved</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...report.summary].reverse().map((m) => (
                  <TableRow key={m.month}>
                    <TableCell className="pl-4 font-medium">{formatMonth(m.month)}</TableCell>
                    <TableCell className="tabular text-right">{money(m.income)}</TableCell>
                    <TableCell className="tabular text-right">{money(m.expenses)}</TableCell>
                    <TableCell
                      className={`tabular text-right ${m.net < 0 ? "text-negative" : "text-positive"}`}
                    >
                      {money(m.net, true)}
                    </TableCell>
                    <TableCell className="tabular pr-4 text-right text-muted-foreground">
                      {m.savingsRate === null ? "—" : formatPercent(m.savingsRate)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="pl-4">Total</TableCell>
                  <TableCell className="tabular text-right">
                    {money(report.totals.income)}
                  </TableCell>
                  <TableCell className="tabular text-right">
                    {money(report.totals.expenses)}
                  </TableCell>
                  <TableCell className="tabular text-right">
                    {money(report.totals.net, true)}
                  </TableCell>
                  <TableCell className="tabular pr-4 text-right">
                    {totalSavingsRate === null ? "—" : formatPercent(totalSavingsRate)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>

        <div className="space-y-4 xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Top categories</CardTitle>
              <CardDescription>12-month totals and monthly averages.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {report.categories.slice(0, 8).map((c) => (
                  <li key={c.key} className="flex items-center gap-3">
                    <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{c.name}</span>
                    <span className="tabular text-right text-sm">
                      {money(c.total)}
                      <span className="block text-xs text-muted-foreground">
                        {formatMoney(c.average, user.currency)}/mo
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card id="insights" className="scroll-mt-20">
            <CardHeader>
              <CardTitle>All alerts this month</CardTitle>
              <CardDescription>Everything our anomaly detection noticed.</CardDescription>
            </CardHeader>
            <CardContent>
              {dashboard.insights.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing unusual this month.</p>
              ) : (
                <InsightList insights={dashboard.insights} />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
