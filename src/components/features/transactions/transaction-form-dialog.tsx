"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { CategoryIcon } from "@/components/category-icon";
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
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { localizeCategoryName } from "@/i18n/category-names";
import { useFieldError } from "@/i18n/use-field-error";
import { useToastMessage } from "@/i18n/use-toast-message";
import { toDateKey } from "@/lib/dates";
import { currencyFractionDigits, currencyStep, fromMinorUnits } from "@/lib/money";
import type { CategoryOption } from "@/lib/types";
import {
  transactionSchema,
  type TransactionInput,
  type TransactionValues,
} from "@/lib/validations";
import type { ActionResult } from "@/server/action-result";
import { createTransaction, updateTransaction } from "@/server/actions/transactions";

export type EditableTransaction = {
  id: string;
  type: "income" | "expense";
  amount: number;
  date: string;
  categoryId: string | null;
  description: string;
  notes: string | null;
};

export function TransactionFormDialog({
  categories,
  currency,
  transaction,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  categories: CategoryOption[];
  currency: string;
  transaction?: EditableTransaction;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const isEdit = Boolean(transaction);
  const t = useTranslations("transactions");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? t("editTitle") : t("add")}</DialogTitle>
          <DialogDescription>
            {isEdit ? t("editDescription") : t("addDescription")}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <TransactionForm
            categories={categories}
            currency={currency}
            transaction={transaction}
            onDone={() => setOpen(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function TransactionForm({
  categories,
  currency,
  transaction,
  onDone,
}: {
  categories: CategoryOption[];
  currency: string;
  transaction?: EditableTransaction;
  onDone: () => void;
}) {
  const t = useTranslations("transactions");
  const tc = useTranslations("common");
  const locale = useLocale();
  const fieldError = useFieldError();
  const toastMessage = useToastMessage();
  const [pending, startTransition] = useTransition();
  const form = useForm<TransactionInput, unknown, TransactionValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: transaction
      ? {
          type: transaction.type,
          amount: fromMinorUnits(transaction.amount),
          date: transaction.date,
          categoryId: transaction.categoryId ?? "",
          description: transaction.description,
          notes: transaction.notes ?? "",
        }
      : {
          type: "expense",
          amount: "" as unknown as number,
          date: toDateKey(new Date()),
          categoryId: "",
          description: "",
          notes: "",
        },
  });

  const type = useWatch({ control: form.control, name: "type" });
  const options = categories.filter((c) => c.type === type);

  const onSubmit = (values: TransactionValues) =>
    startTransition(async () => {
      const result: ActionResult = transaction
        ? await updateTransaction(transaction.id, values)
        : await createTransaction(values);
      if (!result.ok) {
        for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(field as keyof TransactionInput, { message: messages[0] });
        }
        toast.error(toastMessage(result.error));
        return;
      }
      toast.success(toastMessage(result.message, result.values));
      onDone();
    });

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-5">
        <Controller
          control={form.control}
          name="type"
          render={({ field }) => (
            <ToggleGroup
              type="single"
              variant="outline"
              className="w-full"
              value={field.value}
              onValueChange={(value) => {
                if (!value) return;
                field.onChange(value);
                form.setValue("categoryId", "");
              }}
            >
              <ToggleGroupItem value="expense" className="flex-1 data-[state=on]:text-expense">
                {tc("expense")}
              </ToggleGroupItem>
              <ToggleGroupItem value="income" className="flex-1 data-[state=on]:text-income">
                {tc("income")}
              </ToggleGroupItem>
            </ToggleGroup>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <Field data-invalid={!!form.formState.errors.amount}>
            <FieldLabel htmlFor="amount">{t("amount", { currency })}</FieldLabel>
            <Input
              id="amount"
              type="number"
              inputMode="decimal"
              step={currencyStep(currency)}
              min="0"
              placeholder={(0).toFixed(currencyFractionDigits(currency))}
              autoFocus={!transaction}
              className="tabular"
              aria-invalid={!!form.formState.errors.amount}
              {...form.register("amount")}
            />
            <FieldError errors={[fieldError(form.formState.errors.amount)]} />
          </Field>
          <Field data-invalid={!!form.formState.errors.date}>
            <FieldLabel htmlFor="date">{t("date")}</FieldLabel>
            <Input
              id="date"
              type="date"
              aria-invalid={!!form.formState.errors.date}
              {...form.register("date")}
            />
            <FieldError errors={[fieldError(form.formState.errors.date)]} />
          </Field>
        </div>

        <Field data-invalid={!!form.formState.errors.description}>
          <FieldLabel htmlFor="description">{t("descriptionLabel")}</FieldLabel>
          <Input
            id="description"
            placeholder={type === "expense" ? t("expensePlaceholder") : t("incomePlaceholder")}
            aria-invalid={!!form.formState.errors.description}
            {...form.register("description")}
          />
          <FieldError errors={[fieldError(form.formState.errors.description)]} />
        </Field>

        <Controller
          control={form.control}
          name="categoryId"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="category">{t("category")}</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="category" className="w-full" aria-invalid={fieldState.invalid}>
                  <SelectValue placeholder={t("chooseCategory")} />
                </SelectTrigger>
                <SelectContent position="popper" className="max-h-72">
                  {options.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                      {localizeCategoryName(c.name, locale, c.nameAr)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError errors={[fieldError(fieldState.error)]} />
            </Field>
          )}
        />

        <Field data-invalid={!!form.formState.errors.notes}>
          <FieldLabel htmlFor="notes">
            {t("notes")} <span className="font-normal text-muted-foreground">{t("optional")}</span>
          </FieldLabel>
          <Textarea
            id="notes"
            rows={2}
            placeholder={t("notesPlaceholder")}
            {...form.register("notes")}
          />
          <FieldError errors={[fieldError(form.formState.errors.notes)]} />
        </Field>
      </FieldGroup>

      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone}>
          {tc("cancel")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          {transaction ? t("saveChanges") : t("add")}
        </Button>
      </DialogFooter>
    </form>
  );
}
