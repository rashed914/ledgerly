"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import { TransactionFormDialog } from "@/components/features/transactions/transaction-form-dialog";
import { Button } from "@/components/ui/button";
import type { CategoryOption } from "@/lib/types";

export function AddTransactionButton({
  categories,
  currency,
  label,
  variant = "default",
}: {
  categories: CategoryOption[];
  currency: string;
  label?: string;
  variant?: "default" | "outline";
}) {
  const t = useTranslations("transactions");
  return (
    <TransactionFormDialog
      categories={categories}
      currency={currency}
      trigger={
        <Button variant={variant}>
          <Plus /> {label ?? t("add")}
        </Button>
      }
    />
  );
}
