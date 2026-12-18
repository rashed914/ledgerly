import { Target } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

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
import { localizeCategoryName } from "@/i18n/category-names";
import { Link } from "@/i18n/navigation";
import { formatMoney } from "@/lib/money";
import type { DashboardData } from "@/server/queries";

export function BudgetsSnapshot({
  budgets,
  currency,
}: {
  budgets: DashboardData["budgets"];
  currency: string;
}) {
  const t = useTranslations("cards");
  const locale = useLocale();
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t("budgetsTitle")}</CardTitle>
        <CardDescription>{t("budgetsDescription")}</CardDescription>
        <CardAction>
          <Link href="/budgets" className="text-sm font-medium text-primary hover:underline">
            {t("manage")}
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {budgets.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-8 text-center">
            <Target className="size-6 text-muted-foreground" aria-hidden="true" />
            <p className="max-w-56 text-sm text-muted-foreground">{t("budgetsEmpty")}</p>
            <Button size="sm" variant="outline" asChild>
              <Link href="/budgets">{t("createBudget")}</Link>
            </Button>
          </div>
        ) : (
          <ul className="space-y-4">
            {budgets.slice(0, 5).map((b) => (
              <li key={b.id} className="flex items-start gap-3">
                <CategoryIcon icon={b.icon} color={b.color} size="sm" className="mt-0.5" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium">
                      {localizeCategoryName(b.name, locale, b.nameAr)}
                    </span>
                    <span className="tabular shrink-0 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {formatMoney(b.spent, currency, { locale })}
                      </span>{" "}
                      / {formatMoney(b.budget, currency, { locale })}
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
