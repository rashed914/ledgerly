import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { addMonths, formatMonth } from "@/lib/dates";

/** Previous / next month navigation that preserves other query params. */
export function MonthSwitcher({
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
  const next = addMonths(month, 1);
  const isLatest = month >= currentMonth;

  return (
    <div className="flex items-center gap-1 rounded-lg border bg-card p-0.5 shadow-xs">
      <Button variant="ghost" size="icon-sm" asChild>
        <Link href={href(addMonths(month, -1))} aria-label="Previous month" scroll={false}>
          <ChevronLeft />
        </Link>
      </Button>
      <span className="tabular min-w-32 text-center text-sm font-medium">{formatMonth(month)}</span>
      {isLatest ? (
        <Button variant="ghost" size="icon-sm" disabled aria-label="Next month">
          <ChevronRight />
        </Button>
      ) : (
        <Button variant="ghost" size="icon-sm" asChild>
          <Link href={href(next)} aria-label="Next month" scroll={false}>
            <ChevronRight />
          </Link>
        </Button>
      )}
      {month !== currentMonth ? (
        <Button variant="ghost" size="sm" asChild className="text-xs">
          <Link href={href(currentMonth)} scroll={false}>
            Today
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
