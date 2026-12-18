import { ChevronLeft, ChevronRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { addMonths, formatMonth } from "@/lib/dates";

/** Previous / next month navigation that preserves other query params. */
export async function MonthSwitcher({
  month,
  currentMonth,
  pathname,
  params = {},
}: {
  month: string;
  currentMonth: string;
  pathname: string;
  params?: Record<string, string | undefined>;
}) {
  const href = (m: string) => {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(params))
      if (v && k !== "month" && k !== "page") search.set(k, v);
    if (m !== currentMonth) search.set("month", m);
    const qs = search.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };
  const t = await getTranslations("common");
  const tn = await getTranslations("nav");
  const locale = await getLocale();
  const next = addMonths(month, 1);
  const isLatest = month >= currentMonth;

  return (
    <div className="flex items-center gap-1 rounded-lg border bg-card p-0.5 shadow-xs">
      <Button variant="ghost" size="icon-sm" asChild>
        <Link href={href(addMonths(month, -1))} aria-label={t("previousMonth")} scroll={false}>
          <ChevronLeft className="rtl:rotate-180" />
        </Link>
      </Button>
      <span className="tabular min-w-32 text-center text-sm font-medium">
        {formatMonth(month, "long", locale)}
      </span>
      {isLatest ? (
        <Button variant="ghost" size="icon-sm" disabled aria-label={t("nextMonth")}>
          <ChevronRight className="rtl:rotate-180" />
        </Button>
      ) : (
        <Button variant="ghost" size="icon-sm" asChild>
          <Link href={href(next)} aria-label={t("nextMonth")} scroll={false}>
            <ChevronRight className="rtl:rotate-180" />
          </Link>
        </Button>
      )}
      {month !== currentMonth ? (
        <Button variant="ghost" size="sm" asChild className="text-xs">
          <Link href={href(currentMonth)} scroll={false}>
            {tn("today")}
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
