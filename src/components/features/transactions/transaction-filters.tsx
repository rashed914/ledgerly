"use client";

import { Search, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { CategoryIcon } from "@/components/category-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { localizeCategoryName } from "@/i18n/category-names";
import { formatMonth } from "@/lib/dates";
import type { CategoryOption } from "@/lib/types";

export type FilterState = {
  q?: string;
  type?: string;
  category?: string;
  month: string; // YYYY-MM or "all"
};

export function TransactionFilters({
  filters,
  months,
  categories,
}: {
  filters: FilterState;
  months: string[];
  categories: CategoryOption[];
}) {
  const t = useTranslations("transactions");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(filters.q ?? "");
  const first = useRef(true);

  const apply = (patch: Partial<FilterState>) => {
    const next = { ...filters, ...patch };
    const params = new URLSearchParams();
    if (next.q) params.set("q", next.q);
    if (next.type) params.set("type", next.type);
    if (next.category) params.set("category", next.category);
    if (next.month && next.month !== months[0]) params.set("month", next.month);
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => {
      if ((filters.q ?? "") !== query.trim()) apply({ q: query.trim() || undefined });
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const hasFilters = Boolean(
    filters.q || filters.type || filters.category || filters.month !== months[0],
  );

  return (
    <div
      className="flex flex-col gap-2 xl:flex-row xl:items-center"
      data-pending={pending || undefined}
    >
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPlaceholder")}
          className="ps-8"
          aria-label={t("searchLabel")}
        />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <Select value={filters.month} onValueChange={(month) => apply({ month })}>
          <SelectTrigger className="w-full sm:w-44" aria-label={t("period")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {months.map((m, i) => (
              <SelectItem key={m} value={m}>
                {i === 0 ? t("thisMonth") : formatMonth(m, "long", locale)}
              </SelectItem>
            ))}
            <SelectSeparator />
            <SelectItem value="all">{t("allTime")}</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={filters.type ?? "all"}
          onValueChange={(type) =>
            apply({ type: type === "all" ? undefined : type, category: undefined })
          }
        >
          <SelectTrigger className="w-full sm:w-36" aria-label={t("type")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">{t("allTypes")}</SelectItem>
            <SelectItem value="expense">{tc("expenses")}</SelectItem>
            <SelectItem value="income">{tc("income")}</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={filters.category ?? "all"}
          onValueChange={(category) =>
            apply({ category: category === "all" ? undefined : category })
          }
        >
          <SelectTrigger className="col-span-2 w-full sm:w-48" aria-label={t("category")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" className="max-h-80">
            <SelectItem value="all">{t("allCategories")}</SelectItem>
            {(["expense", "income"] as const)
              .filter((kind) => !filters.type || filters.type === kind)
              .map((kind) => (
                <SelectGroup key={kind}>
                  <SelectLabel>{kind === "expense" ? tc("expenses") : tc("income")}</SelectLabel>
                  {categories
                    .filter((c) => c.type === kind)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                        {localizeCategoryName(c.name, locale, c.nameAr)}
                      </SelectItem>
                    ))}
                </SelectGroup>
              ))}
          </SelectContent>
        </Select>
        {hasFilters ? (
          <Button
            variant="ghost"
            className="col-span-2 sm:col-span-1"
            onClick={() => {
              setQuery("");
              apply({ q: undefined, type: undefined, category: undefined, month: months[0] });
            }}
          >
            <X /> {t("reset")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
