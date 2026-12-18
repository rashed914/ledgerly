import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { CashflowChart } from "@/components/features/dashboard/charts";
import { BudgetsSnapshot } from "@/components/features/dashboard/budgets-snapshot";
import { CategoryBreakdown } from "@/components/features/dashboard/category-breakdown";
import { ForecastCard } from "@/components/features/dashboard/forecast-card";
import { InsightsPanel } from "@/components/features/dashboard/insights-panel";
import { KpiCards } from "@/components/features/dashboard/kpi-cards";
import { RecentTransactions } from "@/components/features/dashboard/recent-transactions";
import { Welcome } from "@/components/features/dashboard/welcome";
import { AddTransactionButton } from "@/components/features/transactions/add-transaction-button";
import { MonthSwitcher } from "@/components/month-switcher";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMonth, toDateKey, toMonthKey } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { getMonthParam } from "@/lib/search-params";
import { getCategories, getDashboardData } from "@/server/queries";
import { requireUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("dashboard");
  return { title: t("title") };
}

export default function DashboardPage({ searchParams }: PageProps<"/[locale]/dashboard">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

function partOfDay(hour: number) {
  if (hour < 12) return "morning";
  if (hour < 18) return "afternoon";
  return "evening";
}

async function Dashboard({
  searchParams,
}: {
  searchParams: PageProps<"/[locale]/dashboard">["searchParams"];
}) {
  const user = await requireUser();
  const t = await getTranslations("dashboard");
  const locale = await getLocale();
  const params = await searchParams;
  const now = new Date();
  const today = toDateKey(now);
  const currentMonth = toMonthKey(now);
  const month = getMonthParam(params, currentMonth);

  const [data, categories] = await Promise.all([
    getDashboardData({ userId: user.id, month, today }),
    getCategories(user.id),
  ]);
  const categoryOptions = categories.map(({ id, name, nameAr, type, color, icon }) => ({
    id,
    name,
    nameAr,
    type,
    color,
    icon,
  }));

  if (!data.hasAnyData && month === currentMonth) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("title")} description={formatMonth(month, "long", locale)} />
        <Welcome name={user.displayName} categories={categoryOptions} currency={user.currency} />
      </div>
    );
  }

  const yearIncome = data.monthlySeries.reduce((s, m) => s + m.income, 0);
  const yearExpenses = data.monthlySeries.reduce((s, m) => s + m.expenses, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("greeting", {
          part: partOfDay(now.getHours()),
          name: user.displayName.split(" ")[0],
        })}
        description={
          month === currentMonth
            ? t("thisMonth")
            : t("lookingBack", { month: formatMonth(month, "long", locale) })
        }
        actions={
          <>
            <MonthSwitcher month={month} currentMonth={currentMonth} pathname="/dashboard" />
            <AddTransactionButton categories={categoryOptions} currency={user.currency} />
          </>
        }
      />

      <KpiCards kpis={data.kpis} currency={user.currency} />

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <ForecastCard data={data} currency={user.currency} />
        </div>
        <div className="lg:col-span-2">
          <InsightsPanel insights={data.insights} currency={user.currency} />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("cashflowTitle")}</CardTitle>
          <CardDescription>
            {t("cashflowDescription", {
              income: formatMoney(yearIncome, user.currency, { compact: true, locale }),
              expenses: formatMoney(yearExpenses, user.currency, { compact: true, locale }),
            })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CashflowChart data={data.monthlySeries} currency={user.currency} />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        <CategoryBreakdown
          items={data.categoryBreakdown}
          total={data.kpis.expenses}
          currency={user.currency}
          month={month}
        />
        <BudgetsSnapshot budgets={data.budgets} currency={user.currency} />
        <RecentTransactions items={data.recent} currency={user.currency} />
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-9 w-64" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-30 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <Skeleton className="h-104 rounded-xl lg:col-span-3" />
        <Skeleton className="h-104 rounded-xl lg:col-span-2" />
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
