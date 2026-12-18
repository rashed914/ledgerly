"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { cn } from "cn";

import { ICONS } from "@/components/category-icon";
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { translateCategoryName } from "@/i18n/category-names";
import { useFieldError } from "@/i18n/use-field-error";
import { useToastMessage } from "@/i18n/use-toast-message";
import { CATEGORY_COLORS, CATEGORY_ICONS, type CategoryIcon } from "@/lib/constants";
import type { CategoryOption } from "@/lib/types";
import { categorySchema, type CategoryValues } from "@/lib/validations";
import { createCategory, updateCategory } from "@/server/actions/categories";

export function CategoryDialog({
  category,
  defaultType = "expense",
  trigger,
}: {
  category?: CategoryOption;
  defaultType?: "income" | "expense";
  trigger: React.ReactNode;
}) {
  const t = useTranslations("categories");
  const tc = useTranslations("common");
  const fieldError = useFieldError();
  const toastMessage = useToastMessage();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const defaults: CategoryValues = category
    ? {
        name: category.name,
        nameAr: category.nameAr ?? "",
        type: category.type,
        color: category.color,
        icon: category.icon as CategoryIcon,
      }
    : {
        name: "",
        nameAr: "",
        type: defaultType,
        color: CATEGORY_COLORS[0],
        icon: "circle-ellipsis",
      };
  const form = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: defaults,
  });

  const typedName = useWatch({ control: form.control, name: "name" });

  const onSubmit = (values: CategoryValues) =>
    startTransition(async () => {
      const result = category
        ? await updateCategory(category.id, values)
        : await createCategory(values);
      if (!result.ok) {
        toast.error(toastMessage(result.error));
        return;
      }
      toast.success(toastMessage(result.message));
      setOpen(false);
    });

  const color = useWatch({ control: form.control, name: "color" });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) form.reset(defaults);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{category ? t("editTitle") : t("new")}</DialogTitle>
          <DialogDescription>{t("dialogDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup className="gap-5">
            {!category ? (
              <Controller
                control={form.control}
                name="type"
                render={({ field }) => (
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    className="w-full"
                    value={field.value}
                    onValueChange={(v) => v && field.onChange(v)}
                  >
                    <ToggleGroupItem value="expense" className="flex-1">
                      {tc("expense")}
                    </ToggleGroupItem>
                    <ToggleGroupItem value="income" className="flex-1">
                      {tc("income")}
                    </ToggleGroupItem>
                  </ToggleGroup>
                )}
              />
            ) : null}
            <Field data-invalid={!!form.formState.errors.name}>
              <FieldLabel htmlFor="category-name">{t("name")}</FieldLabel>
              <Input
                id="category-name"
                autoFocus
                placeholder={t("namePlaceholder")}
                {...form.register("name")}
              />
              <FieldError errors={[fieldError(form.formState.errors.name)]} />
            </Field>
            <Field data-invalid={!!form.formState.errors.nameAr}>
              <FieldLabel htmlFor="category-name-ar">
                {t("nameAr")}{" "}
                <span className="font-normal text-muted-foreground">{t("optional")}</span>
              </FieldLabel>
              <Input
                id="category-name-ar"
                dir="rtl"
                lang="ar"
                placeholder={translateCategoryName(typedName ?? "", "ar") ?? ""}
                {...form.register("nameAr")}
              />
              <FieldDescription>{t("nameArHint")}</FieldDescription>
              <FieldError errors={[fieldError(form.formState.errors.nameAr)]} />
            </Field>
            <Controller
              control={form.control}
              name="color"
              render={({ field }) => (
                <Field>
                  <FieldLabel>{t("color")}</FieldLabel>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("color")}>
                    {CATEGORY_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        role="radio"
                        aria-checked={field.value === c}
                        aria-label={c}
                        onClick={() => field.onChange(c)}
                        className="flex size-7 items-center justify-center rounded-full ring-offset-2 ring-offset-background transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        style={{ backgroundColor: c }}
                      >
                        {field.value === c ? <Check className="size-4 text-white" /> : null}
                      </button>
                    ))}
                  </div>
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="icon"
              render={({ field }) => (
                <Field>
                  <FieldLabel>{t("icon")}</FieldLabel>
                  <div
                    className="grid grid-cols-9 gap-1.5"
                    role="radiogroup"
                    aria-label={t("icon")}
                  >
                    {CATEGORY_ICONS.map((name) => {
                      const Icon = ICONS[name];
                      const active = field.value === name;
                      return (
                        <button
                          key={name}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          aria-label={name.replace(/-/g, " ")}
                          onClick={() => field.onChange(name)}
                          className={cn(
                            "flex aspect-square items-center justify-center rounded-md border transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                            active && "border-transparent",
                          )}
                          style={
                            active
                              ? {
                                  backgroundColor: `${color}22`,
                                  color,
                                  boxShadow: `inset 0 0 0 1.5px ${color}`,
                                }
                              : undefined
                          }
                        >
                          <Icon className="size-4" />
                        </button>
                      );
                    })}
                  </div>
                </Field>
              )}
            />
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {tc("cancel")}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : null}
              {category ? tc("save") : t("create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
