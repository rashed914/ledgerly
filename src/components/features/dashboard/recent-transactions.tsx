import { useLocale, useTranslations } from "next-intl";

import { CategoryIcon } from "@/components/category-icon";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { localizeCategoryName } from "@/i18n/category-names";
import { Link } from "@/i18n/navigation";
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
  const t = useTranslations("cards");
  const tc = useTranslations("common");
  const locale = useLocale();
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t("recentTitle")}</CardTitle>
        <CardDescription>{t("recentDescription")}</CardDescription>
        <CardAction>
          <Link href="/transactions" className="text-sm font-medium text-primary hover:underline">
            {tc("viewAll")}
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
            {t("recentEmpty")}
          </p>
        ) : (
          <ul className="-my-2 divide-y">
            {items.map((tx) => (
              <li key={tx.id} className="flex items-center gap-3 py-2.5">
                <CategoryIcon icon={tx.category?.icon} color={tx.category?.color} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{tx.description}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {localizeCategoryName(
                      tx.category?.name ?? "Uncategorized",
                      locale,
                      tx.category?.nameAr,
                    )}{" "}
                    · {formatDate(tx.date, locale)}
                  </p>
                </div>
                <span
                  className={`tabular text-sm font-medium ${tx.type === "income" ? "text-positive" : ""}`}
                >
                  {formatMoney(tx.type === "income" ? tx.amount : -tx.amount, currency, {
                    signed: true,
                    locale,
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
