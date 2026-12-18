import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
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
import { localizeCategoryName } from "@/i18n/category-names";
import { formatMonth, toDateKey, toMonthKey } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";
import { getDashboardData, getYearReport } from "@/server/queries";
import { requireUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("reports");
  return { title: t("title") };
}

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
  const t = await getTranslations("reports");
  const tc = await getTranslations("common");
  const locale = await getLocale();
  const now = new Date();
  const month = toMonthKey(now);
  const [report, dashboard] = await Promise.all([
    getYearReport({ userId: user.id, endMonth: month }),
    getDashboardData({ userId: user.id, month, today: toDateKey(now) }),
  ]);
  const money = (v: number, signed = false) => formatMoney(v, user.currency, { signed, locale });
  const percent = (ratio: number) => formatPercent(ratio, 0, locale);
  const series = report.series.map((s) => ({
    ...s,
    name: localizeCategoryName(s.name, locale, s.nameAr),
  }));
  const totalSavingsRate =
    report.totals.income > 0 ? report.totals.net / report.totals.income : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        description={`${formatMonth(report.startMonth, "long", locale)} – ${formatMonth(report.endMonth, "long", locale)}`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: t("totalIncome"), value: money(report.totals.income) },
          { label: t("totalExpenses"), value: money(report.totals.expenses) },
          {
            label: t("netSaved"),
            value: money(report.totals.net, true),
            negative: report.totals.net < 0,
          },
          {
            label: t("savingsRate"),
            value: totalSavingsRate === null ? "—" : percent(totalSavingsRate),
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
          <CardTitle>{t("trendTitle")}</CardTitle>
          <CardDescription>{t("trendDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          {report.series.length === 0 ? (
            <p className="rounded-lg border border-dashed py-16 text-center text-sm text-muted-foreground">
              {t("trendEmpty")}
            </p>
          ) : (
            <CategoryTrendChart data={report.stacked} series={series} currency={user.currency} />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader>
            <CardTitle>{t("summaryTitle")}</CardTitle>
            <CardDescription>{t("summaryDescription")}</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("month")}</TableHead>
                  <TableHead className="text-end">{tc("income")}</TableHead>
                  <TableHead className="text-end">{tc("expenses")}</TableHead>
                  <TableHead className="text-end">{t("net")}</TableHead>
                  <TableHead className="pe-4 text-end">{t("saved")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...report.summary].reverse().map((m) => (
                  <TableRow key={m.month}>
                    <TableCell className="ps-4 font-medium">
                      {formatMonth(m.month, "long", locale)}
                    </TableCell>
                    <TableCell className="tabular text-end">{money(m.income)}</TableCell>
                    <TableCell className="tabular text-end">{money(m.expenses)}</TableCell>
                    <TableCell
                      className={`tabular text-end ${m.net < 0 ? "text-negative" : "text-positive"}`}
                    >
                      {money(m.net, true)}
                    </TableCell>
                    <TableCell className="tabular pe-4 text-end text-muted-foreground">
                      {m.savingsRate === null ? "—" : percent(m.savingsRate)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="ps-4">{t("total")}</TableCell>
                  <TableCell className="tabular text-end">{money(report.totals.income)}</TableCell>
                  <TableCell className="tabular text-end">
                    {money(report.totals.expenses)}
                  </TableCell>
                  <TableCell className="tabular text-end">
                    {money(report.totals.net, true)}
                  </TableCell>
                  <TableCell className="tabular pe-4 text-end">
                    {totalSavingsRate === null ? "—" : percent(totalSavingsRate)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>

        <div className="space-y-4 xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>{t("topTitle")}</CardTitle>
              <CardDescription>{t("topDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {report.categories.slice(0, 8).map((c) => (
                  <li key={c.key} className="flex items-center gap-3">
                    <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {localizeCategoryName(c.name, locale, c.nameAr)}
                    </span>
                    <span className="tabular text-end text-sm">
                      {money(c.total)}
                      <span className="block text-xs text-muted-foreground">
                        {t("perMonth", { amount: money(c.average) })}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card id="insights" className="scroll-mt-20">
            <CardHeader>
              <CardTitle>{t("alertsTitle")}</CardTitle>
              <CardDescription>{t("alertsDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              {dashboard.insights.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("alertsEmpty")}</p>
              ) : (
                <InsightList insights={dashboard.insights} currency={user.currency} />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
