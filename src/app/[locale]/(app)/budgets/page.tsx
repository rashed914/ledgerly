import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { CategoryIcon } from "@/components/category-icon";
import { BudgetMeter } from "@/components/features/budget-meter";
import { BudgetDialog } from "@/components/features/budgets/budget-dialog";
import { MonthSwitcher } from "@/components/month-switcher";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toDateKey, toMonthKey } from "@/lib/dates";
import { localizeCategoryName } from "@/i18n/category-names";
import { formatMoney, formatPercent } from "@/lib/money";
import { getMonthParam } from "@/lib/search-params";
import { getBudgetOverview } from "@/server/queries";
import { requireUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("budgets");
  return { title: t("title") };
}

export default function BudgetsPage({ searchParams }: PageProps<"/[locale]/budgets">) {
  return (
    <Suspense fallback={<BudgetsSkeleton />}>
      <Budgets searchParams={searchParams} />
    </Suspense>
  );
}

async function Budgets({
  searchParams,
}: {
  searchParams: PageProps<"/[locale]/budgets">["searchParams"];
}) {
  const user = await requireUser();
  const t = await getTranslations("budgets");
  const locale = await getLocale();
  const money = (minor: number, compact = false) =>
    formatMoney(minor, user.currency, { locale, compact });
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
        title={t("title")}
        description={t("description")}
        actions={<MonthSwitcher month={month} currentMonth={currentMonth} pathname="/budgets" />}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: t("totalBudgeted"),
            value: money(totals.budget),
            hint: t("categoriesCount", { count: budgeted.length }),
          },
          {
            label: t("spent"),
            value: money(totals.spent),
            hint:
              totals.budget > 0
                ? t(remaining >= 0 ? "usedLeft" : "usedOver", {
                    percent: formatPercent(totals.spent / totals.budget, 0, locale),
                    amount: money(Math.abs(remaining)),
                  })
                : t("noBudgets"),
          },
          {
            label: inProgress ? t("projectedEnd") : t("final"),
            value: money(inProgress ? totals.projected : totals.spent),
            hint: inProgress
              ? t("daysRemaining", { count: progress.totalDays - progress.elapsedDays })
              : t("monthComplete"),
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
          <CardTitle>{t("yourBudgets")}</CardTitle>
          <CardDescription>{t("yourBudgetsDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          {budgeted.length === 0 ? (
            <p className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
              {t("empty")}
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
                      <p className="truncate font-medium">
                        {localizeCategoryName(row.category.name, locale, row.category.nameAr)}
                      </p>
                      <p className="tabular text-xs text-muted-foreground">
                        {t("perMonth", { amount: money(row.budget!) })}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="tabular flex justify-between text-xs text-muted-foreground">
                      <span>{t("spentAmount", { amount: money(row.spent) })}</span>
                      {inProgress ? (
                        <span>{t("projectedAmount", { amount: money(row.projected) })}</span>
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
                        ? t("left", { amount: money(row.budget! - row.spent) })
                        : t("over", { amount: money(row.spent - row.budget!) })}
                    </span>
                    <BudgetDialog
                      categoryId={row.category.id}
                      categoryName={localizeCategoryName(
                        row.category.name,
                        locale,
                        row.category.nameAr,
                      )}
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
            <CardTitle>{t("unbudgeted")}</CardTitle>
            <CardDescription>{t("unbudgetedDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {unbudgeted.map((row) => (
                <li key={row.category.id} className="flex items-center gap-3 rounded-lg border p-3">
                  <CategoryIcon icon={row.category.icon} color={row.category.color} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {localizeCategoryName(row.category.name, locale, row.category.nameAr)}
                    </p>
                    <p className="tabular truncate text-xs text-muted-foreground">
                      {t("thisMonth", { amount: money(row.spent) })}
                      {row.average !== null
                        ? ` · ${t("average", { amount: money(row.average, true) })}`
                        : ""}
                    </p>
                  </div>
                  <BudgetDialog
                    categoryId={row.category.id}
                    categoryName={localizeCategoryName(
                      row.category.name,
                      locale,
                      row.category.nameAr,
                    )}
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
