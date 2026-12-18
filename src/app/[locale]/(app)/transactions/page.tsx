import { ArrowLeftRight, Download } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { AddTransactionButton } from "@/components/features/transactions/add-transaction-button";
import { ImportDialog } from "@/components/features/transactions/import-dialog";
import { TransactionFilters } from "@/components/features/transactions/transaction-filters";
import { TransactionsTable } from "@/components/features/transactions/transactions-table";
import { PageHeader } from "@/components/page-header";
import { PaginationLinks } from "@/components/pagination-links";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { addMonths, toMonthKey } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { parseTransactionFilters } from "@/lib/transaction-filters";
import { getCategories, getTransactions } from "@/server/queries";
import { requireUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("transactions");
  return { title: t("title") };
}

export default function TransactionsPage({ searchParams }: PageProps<"/[locale]/transactions">) {
  return (
    <Suspense fallback={<TransactionsSkeleton />}>
      <Transactions searchParams={searchParams} />
    </Suspense>
  );
}

async function Transactions({
  searchParams,
}: {
  searchParams: PageProps<"/[locale]/transactions">["searchParams"];
}) {
  const user = await requireUser();
  const t = await getTranslations("transactions");
  const tc = await getTranslations("common");
  const locale = await getLocale();
  const params = await searchParams;
  const currentMonth = toMonthKey(new Date());
  const filters = parseTransactionFilters(params, currentMonth);

  const [categories, data] = await Promise.all([
    getCategories(user.id),
    getTransactions(user.id, filters.query),
  ]);
  const categoryOptions = categories.map(({ id, name, nameAr, type, color, icon }) => ({
    id,
    name,
    nameAr,
    type,
    color,
    icon,
  }));
  const months = Array.from({ length: 12 }, (_, i) => addMonths(currentMonth, -i));

  const urlFor = (base: string, extra: Record<string, string> = {}) => {
    const search = new URLSearchParams();
    if (filters.q) search.set("q", filters.q);
    if (filters.type) search.set("type", filters.type);
    if (filters.category) search.set("category", filters.category);
    if (filters.month !== currentMonth) search.set("month", filters.month);
    for (const [k, v] of Object.entries(extra)) search.set(k, v);
    const qs = search.toString();
    return qs ? `${base}?${qs}` : base;
  };

  const net = data.summary.income - data.summary.expense;
  const filtered = Boolean(filters.q || filters.type || filters.category);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <Button variant="outline" asChild>
              <a href={urlFor("/api/export")} download>
                <Download /> {t("exportCsv")}
              </a>
            </Button>
            <ImportDialog currency={user.currency} />
            <AddTransactionButton categories={categoryOptions} currency={user.currency} />
          </>
        }
      />

      <TransactionFilters
        filters={{
          q: filters.q,
          type: filters.type,
          category: filters.category,
          month: filters.month,
        }}
        months={months}
        categories={categoryOptions}
      />

      <dl className="grid grid-cols-3 divide-x rounded-xl border bg-card text-sm shadow-xs rtl:divide-x-reverse">
        {[
          {
            label: tc("income"),
            value: formatMoney(data.summary.income, user.currency, { locale }),
            className: "text-positive",
          },
          {
            label: tc("expenses"),
            value: formatMoney(data.summary.expense, user.currency, { locale }),
            className: "",
          },
          {
            label: t("net"),
            value: formatMoney(net, user.currency, { signed: true, locale }),
            className: net < 0 ? "text-negative" : "text-positive",
          },
        ].map((s) => (
          <div key={s.label} className="px-4 py-3">
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className={`tabular mt-0.5 text-base font-semibold sm:text-lg ${s.className}`}>
              {s.value}
            </dd>
          </div>
        ))}
      </dl>

      <Card className="gap-0 py-0">
        {data.rows.length === 0 ? (
          <Empty className="py-16">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ArrowLeftRight />
              </EmptyMedia>
              <EmptyTitle>{filtered ? t("noMatches") : t("noneYet")}</EmptyTitle>
              <EmptyDescription>
                {filtered ? t("noMatchesBody") : t("noneYetBody")}
              </EmptyDescription>
            </EmptyHeader>
            {!filtered ? (
              <EmptyContent>
                <div className="flex flex-wrap justify-center gap-2">
                  <AddTransactionButton categories={categoryOptions} currency={user.currency} />
                  <ImportDialog currency={user.currency} />
                </div>
              </EmptyContent>
            ) : null}
          </Empty>
        ) : (
          <>
            <TransactionsTable
              rows={data.rows}
              categories={categoryOptions}
              currency={user.currency}
            />
            <div className="border-t">
              <PaginationLinks
                page={data.page}
                pageCount={data.pageCount}
                total={data.total}
                pageSize={data.pageSize}
                hrefFor={(page) => urlFor("/transactions", page > 1 ? { page: String(page) } : {})}
              />
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

function TransactionsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-8 w-36" />
      </div>
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-16 w-full rounded-xl" />
      <Card className="gap-0 py-0">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 border-b px-4 py-3 last:border-0">
            <Skeleton className="size-8 rounded-lg" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </Card>
    </div>
  );
}
