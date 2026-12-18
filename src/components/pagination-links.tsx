import { ChevronLeft, ChevronRight } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export async function PaginationLinks({
  page,
  pageCount,
  total,
  pageSize,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  hrefFor: (page: number) => string;
}) {
  const t = await getTranslations("common");
  const tn = await getTranslations("nav");
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm text-muted-foreground">
      <span className="tabular">{tn("range", { from, to, total })}</span>
      <div className="flex items-center gap-1">
        <span className="tabular me-2">{t("pageOf", { page, pages: pageCount })}</span>
        {page > 1 ? (
          <Button variant="outline" size="icon-sm" asChild>
            <Link href={hrefFor(page - 1)} aria-label={t("previousPage")}>
              <ChevronLeft className="rtl:rotate-180" />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="icon-sm" disabled aria-label={t("previousPage")}>
            <ChevronLeft className="rtl:rotate-180" />
          </Button>
        )}
        {page < pageCount ? (
          <Button variant="outline" size="icon-sm" asChild>
            <Link href={hrefFor(page + 1)} aria-label={t("nextPage")}>
              <ChevronRight className="rtl:rotate-180" />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="icon-sm" disabled aria-label={t("nextPage")}>
            <ChevronRight className="rtl:rotate-180" />
          </Button>
        )}
      </div>
    </div>
  );
}
