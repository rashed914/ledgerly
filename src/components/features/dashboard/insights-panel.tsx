import { AlertOctagon, AlertTriangle, CheckCircle2, Info, Sparkles } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { cn } from "cn";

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
import type { Insight, InsightSeverity } from "@/lib/analytics";
import { formatMoney, formatPercent } from "@/lib/money";

const SEVERITY: Record<
  InsightSeverity,
  { icon: typeof Info; className: string; iconClass: string }
> = {
  critical: {
    icon: AlertOctagon,
    className: "border-status-critical/30 bg-status-critical/5",
    iconClass: "text-status-critical",
  },
  warning: {
    icon: AlertTriangle,
    className: "border-status-warning/40 bg-status-warning/5",
    iconClass: "text-[#b97f00] dark:text-status-warning",
  },
  info: {
    icon: Info,
    className: "border-income/25 bg-income/5",
    iconClass: "text-income",
  },
  positive: {
    icon: CheckCircle2,
    className: "border-status-good/30 bg-status-good/5",
    iconClass: "text-positive",
  },
};

type InsightsT = Awaited<ReturnType<typeof getTranslations<"insights">>>;

/** Composes an alert's localized title and message from its raw values. */
function insightText(insight: Insight, t: InsightsT, locale: string, currency: string) {
  const v = insight.values;
  const money = (minor = 0) => formatMoney(minor, currency, { locale });
  const period = t(v.inProgress ? "period.partial" : "period.full");
  const args = {
    category: localizeCategoryName(v.category ?? "", locale, v.categoryAr),
    description: v.description ?? "",
    period,
    comparison: v.inProgress
      ? t("comparison.partial")
      : t("comparison.full", { months: v.months ?? 1 }),
    percent: formatPercent(v.ratio ?? 0, 0, locale),
    multiple: new Intl.NumberFormat(locale === "ar" ? "ar-u-nu-latn" : "en-US", {
      maximumFractionDigits: 1,
      minimumFractionDigits: 1,
    }).format(v.multiple ?? 0),
    days: v.daysLeft ?? 0,
    spent: money(v.spent),
    usual: money(v.usual),
    budget: money(v.budget),
    projected: money(v.projected),
    over: money(v.over),
    saved: money(v.saved),
    income: money(v.income),
  };
  return {
    title: t(`${insight.message}.title`, args),
    body: t(`${insight.message}.body`, args),
  };
}

export async function InsightList({
  insights,
  currency,
  limit,
}: {
  insights: Insight[];
  currency: string;
  limit?: number;
}) {
  const t = await getTranslations("insights");
  const locale = await getLocale();
  const shown = limit ? insights.slice(0, limit) : insights;
  return (
    <ul className="space-y-2.5">
      {shown.map((insight) => {
        const s = SEVERITY[insight.severity];
        const text = insightText(insight, t, locale, currency);
        return (
          <li key={insight.id} className={cn("flex gap-3 rounded-lg border p-3", s.className)}>
            <s.icon className={cn("mt-0.5 size-4 shrink-0", s.iconClass)} aria-hidden="true" />
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium">
                <span className="sr-only">{t(`severity.${insight.severity}`)}: </span>
                {text.title}
              </p>
              <p className="text-sm text-muted-foreground">{text.body}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export async function InsightsPanel({
  insights,
  currency,
}: {
  insights: Insight[];
  currency: string;
}) {
  const t = await getTranslations("insights");
  const tc = await getTranslations("common");
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" aria-hidden="true" />
          {t("title")}
        </CardTitle>
        <CardDescription>{t("description")}</CardDescription>
        {insights.length > 4 ? (
          <CardAction>
            <Link
              href="/reports#insights"
              className="text-sm font-medium text-primary hover:underline"
            >
              {tc("viewAll")}
            </Link>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>
        {insights.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-8 text-center">
            <CheckCircle2 className="size-6 text-positive" aria-hidden="true" />
            <p className="text-sm font-medium">{t("allClear")}</p>
            <p className="max-w-60 text-sm text-muted-foreground">{t("allClearBody")}</p>
          </div>
        ) : (
          <InsightList insights={insights} currency={currency} limit={4} />
        )}
      </CardContent>
    </Card>
  );
}
