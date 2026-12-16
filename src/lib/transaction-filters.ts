import { isMonthKey } from "@/lib/dates";
import { getParam, type RawSearchParams } from "@/lib/search-params";
import type { TransactionFilters } from "@/server/queries";

/** Parses and sanitises transaction filters from URL search params. */
export function parseTransactionFilters(params: RawSearchParams, currentMonth: string) {
  const monthParam = getParam(params, "month");
  const month = monthParam === "all" ? "all" : isMonthKey(monthParam) ? monthParam : currentMonth;
  const typeParam = getParam(params, "type");
  const type = typeParam === "income" || typeParam === "expense" ? typeParam : undefined;
  const category = getParam(params, "category") || undefined;
  const q = getParam(params, "q")?.trim().slice(0, 100) || undefined;
  const page = Math.max(1, Number.parseInt(getParam(params, "page") ?? "1", 10) || 1);

  const query: TransactionFilters = {
    month: month === "all" ? undefined : month,
    type,
    categoryId: category,
    q,
    page,
  };
  return { month, type, category, q, page, query };
}
