import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export function PaginationLinks({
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
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm text-muted-foreground">
      <span className="tabular">
        {from}–{to} of {total}
      </span>
      <div className="flex items-center gap-1">
        <span className="tabular mr-2">
          Page {page} of {pageCount}
        </span>
        {page > 1 ? (
          <Button variant="outline" size="icon-sm" asChild>
            <Link href={hrefFor(page - 1)} aria-label="Previous page">
              <ChevronLeft />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="icon-sm" disabled aria-label="Previous page">
            <ChevronLeft />
          </Button>
        )}
        {page < pageCount ? (
          <Button variant="outline" size="icon-sm" asChild>
            <Link href={hrefFor(page + 1)} aria-label="Next page">
              <ChevronRight />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="icon-sm" disabled aria-label="Next page">
            <ChevronRight />
          </Button>
        )}
      </div>
    </div>
  );
}
