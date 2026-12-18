"use client";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { CategoryIcon } from "@/components/category-icon";
import {
  TransactionFormDialog,
  type EditableTransaction,
} from "@/components/features/transactions/transaction-form-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { localizeCategoryName } from "@/i18n/category-names";
import { useToastMessage } from "@/i18n/use-toast-message";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { CategoryOption } from "@/lib/types";
import { deleteTransactions } from "@/server/actions/transactions";

export type TableTransaction = EditableTransaction & {
  category: {
    id: string;
    name: string;
    nameAr?: string | null;
    color: string;
    icon: string;
  } | null;
};

export function TransactionsTable({
  rows,
  categories,
  currency,
}: {
  rows: TableTransaction[];
  categories: CategoryOption[];
  currency: string;
}) {
  const t = useTranslations("transactions");
  const tc = useTranslations("common");
  const locale = useLocale();
  const toastMessage = useToastMessage();
  const uncategorized = localizeCategoryName("Uncategorized", locale);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<TableTransaction | null>(null);
  const [confirm, setConfirm] = useState<string[] | null>(null);
  const [pending, startTransition] = useTransition();

  const visibleSelected = rows.filter((r) => selected.has(r.id)).map((r) => r.id);
  const allSelected = rows.length > 0 && visibleSelected.length === rows.length;

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const runDelete = (ids: string[]) =>
    startTransition(async () => {
      const result = await deleteTransactions(ids);
      if (!result.ok) {
        toast.error(toastMessage(result.error));
        return;
      }
      toast.success(toastMessage(result.message, result.values));
      setSelected(new Set());
      setConfirm(null);
    });

  return (
    <>
      {visibleSelected.length > 0 ? (
        <div className="flex items-center justify-between gap-2 border-b bg-muted/50 px-4 py-2 text-sm">
          <span className="font-medium">{t("selected", { count: visibleSelected.length })}</span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
              {t("clear")}
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setConfirm(visibleSelected)}>
              <Trash2 /> {tc("delete")}
            </Button>
          </div>
        </div>
      ) : null}

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-10 ps-4">
              <input
                type="checkbox"
                aria-label={t("selectAll")}
                className="size-4 accent-primary"
                checked={allSelected}
                onChange={() =>
                  setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)))
                }
              />
            </TableHead>
            <TableHead>{t("colDescription")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("colCategory")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("colDate")}</TableHead>
            <TableHead className="text-end">{t("colAmount")}</TableHead>
            <TableHead className="w-12 pe-4">
              <span className="sr-only">{t("colActions")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id} data-state={selected.has(row.id) ? "selected" : undefined}>
              <TableCell className="ps-4">
                <input
                  type="checkbox"
                  aria-label={t("selectRow", { description: row.description })}
                  className="size-4 accent-primary"
                  checked={selected.has(row.id)}
                  onChange={() => toggle(row.id)}
                />
              </TableCell>
              <TableCell className="w-full max-w-0">
                <div className="flex items-center gap-3">
                  <CategoryIcon icon={row.category?.icon} color={row.category?.color} />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{row.description}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      <span className="md:hidden">
                        {row.category
                          ? localizeCategoryName(row.category.name, locale, row.category.nameAr)
                          : uncategorized}{" "}
                        ·{" "}
                      </span>
                      <span className="sm:hidden">{formatDate(row.date, locale)}</span>
                      <span className="hidden sm:inline">{row.notes}</span>
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {row.category ? (
                  <Badge variant="secondary" className="font-normal">
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: row.category.color }}
                    />
                    {localizeCategoryName(row.category.name, locale, row.category.nameAr)}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground">{uncategorized}</span>
                )}
              </TableCell>
              <TableCell className="hidden whitespace-nowrap text-muted-foreground sm:table-cell">
                {formatDate(row.date, locale)}
              </TableCell>
              <TableCell
                className={`tabular text-end font-medium whitespace-nowrap ${row.type === "income" ? "text-positive" : ""}`}
              >
                {formatMoney(row.type === "income" ? row.amount : -row.amount, currency, {
                  signed: true,
                  locale,
                })}
              </TableCell>
              <TableCell className="pe-4">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("actionsFor", { description: row.description })}
                    >
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setEditing(row)}>
                      <Pencil /> {tc("edit")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={() => setConfirm([row.id])}>
                      <Trash2 /> {tc("delete")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <TransactionFormDialog
        categories={categories}
        currency={currency}
        transaction={editing ?? undefined}
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      />

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteTitle", { count: confirm?.length ?? 1 })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteBody", { count: confirm?.length ?? 1 })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>{tc("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={(e) => {
                e.preventDefault();
                if (confirm) runDelete(confirm);
              }}
            >
              {pending ? t("deleting") : tc("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
