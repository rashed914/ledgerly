"use client";

import { Plus } from "lucide-react";

import { TransactionFormDialog } from "@/components/features/transactions/transaction-form-dialog";
import { Button } from "@/components/ui/button";
import type { CategoryOption } from "@/lib/types";

export function AddTransactionButton({
  categories,
  currency,
  label = "Add transaction",
  variant = "default",
}: {
  categories: CategoryOption[];
  currency: string;
  label?: string;
  variant?: "default" | "outline";
}) {
  return (
    <TransactionFormDialog
      categories={categories}
      currency={currency}
      trigger={
        <Button variant={variant}>
          <Plus /> {label}
        </Button>
      }
    />
  );
}
