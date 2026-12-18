import { NextResponse, type NextRequest } from "next/server";

import { toDateKey, toMonthKey } from "@/lib/dates";
import { transactionsToCsv } from "@/lib/export/csv";
import { parseTransactionFilters } from "@/lib/transaction-filters";
import { getAllTransactionsForExport } from "@/server/queries";
import { getSession } from "@/server/session";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const { query, month } = parseTransactionFilters(params, toMonthKey(new Date()));
  const rows = await getAllTransactionsForExport(session.user.id, query);

  const filename = `ledgerly-transactions-${month === "all" ? toDateKey(new Date()) : month}.csv`;
  return new NextResponse(
    transactionsToCsv(rows, (session.user as { currency?: string | null }).currency ?? "USD"),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    },
  );
}
