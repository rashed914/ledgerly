"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatMoney, currencyStep, fromMinorUnits } from "@/lib/money";
import { budgetSchema, type BudgetInput, type BudgetValues } from "@/lib/validations";
import { deleteBudget, saveBudget } from "@/server/actions/budgets";

export function BudgetDialog({
  categoryId,
  categoryName,
  currency,
  current,
  average,
}: {
  categoryId: string;
  categoryName: string;
  currency: string;
  current: number | null;
  average: number | null;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const form = useForm<BudgetInput, unknown, BudgetValues>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      categoryId,
      amount: current !== null ? fromMinorUnits(current) : ("" as unknown as number),
    },
  });

  const onSubmit = (values: BudgetValues) =>
    startTransition(async () => {
      const result = await saveBudget(values);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setOpen(false);
    });

  const onRemove = () =>
    startTransition(async () => {
      const result = await deleteBudget(categoryId);
      if (result.ok) {
        toast.success(result.message);
        setOpen(false);
      } else toast.error(result.error);
    });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next)
          form.reset({
            categoryId,
            amount: current !== null ? fromMinorUnits(current) : ("" as unknown as number),
          });
      }}
    >
      <DialogTrigger asChild>
        {current !== null ? (
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${categoryName} budget`}>
            <Pencil />
          </Button>
        ) : (
          <Button variant="outline" size="sm">
            <Plus /> Set budget
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {current !== null ? "Edit" : "Set"} {categoryName} budget
          </DialogTitle>
          <DialogDescription>
            A monthly spending limit. It applies to every month.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
          <Field data-invalid={!!form.formState.errors.amount}>
            <FieldLabel htmlFor="budget-amount">Monthly limit ({currency})</FieldLabel>
            <Input
              id="budget-amount"
              type="number"
              inputMode="decimal"
              step={currencyStep(currency)}
              min="0"
              autoFocus
              className="tabular"
              aria-invalid={!!form.formState.errors.amount}
              {...form.register("amount")}
            />
            {average !== null ? (
              <FieldDescription>
                You typically spend {formatMoney(average, currency)} a month here.{" "}
                <button
                  type="button"
                  className="font-medium text-primary hover:underline"
                  onClick={() =>
                    form.setValue("amount", Math.ceil(fromMinorUnits(average) / 10) * 10)
                  }
                >
                  Use it
                </button>
              </FieldDescription>
            ) : null}
            <FieldError errors={[form.formState.errors.amount]} />
          </Field>
          <DialogFooter className="sm:justify-between">
            {current !== null ? (
              <Button type="button" variant="destructive" onClick={onRemove} disabled={pending}>
                <Trash2 /> Remove
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : null}
              Save budget
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
