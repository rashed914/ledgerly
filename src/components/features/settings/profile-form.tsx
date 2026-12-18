"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFieldError } from "@/i18n/use-field-error";
import { useToastMessage } from "@/i18n/use-toast-message";
import { toArabicName } from "@/lib/arabic-name";
import { CURRENCIES } from "@/lib/constants";
import { profileSchema, type ProfileValues } from "@/lib/validations";
import { updateProfile } from "@/server/actions/settings";

export function ProfileForm({
  name,
  nameAr,
  email,
  currency,
}: {
  name: string;
  nameAr: string | null;
  email: string;
  currency: string;
}) {
  const t = useTranslations("settings");
  const locale = useLocale();
  const fieldError = useFieldError();
  const toastMessage = useToastMessage();
  const currencyNames =
    locale === "en" ? null : new Intl.DisplayNames([locale], { type: "currency" });
  const [pending, startTransition] = useTransition();
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name, nameAr: nameAr ?? "", currency },
  });

  const typedName = useWatch({ control: form.control, name: "name" });

  const onSubmit = (values: ProfileValues) =>
    startTransition(async () => {
      const result = await updateProfile(values);
      if (result.ok) {
        toast.success(toastMessage(result.message));
        form.reset(values);
      } else toast.error(toastMessage(result.error));
    });

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
      <FieldGroup className="gap-5">
        <Field data-invalid={!!form.formState.errors.name}>
          <FieldLabel htmlFor="name">{t("name")}</FieldLabel>
          <Input id="name" autoComplete="name" {...form.register("name")} />
          <FieldError errors={[fieldError(form.formState.errors.name)]} />
        </Field>
        <Field data-invalid={!!form.formState.errors.nameAr}>
          <FieldLabel htmlFor="nameAr">
            {t("nameAr")} <span className="font-normal text-muted-foreground">{t("optional")}</span>
          </FieldLabel>
          <Input
            id="nameAr"
            dir="rtl"
            lang="ar"
            placeholder={toArabicName(typedName ?? "")}
            {...form.register("nameAr")}
          />
          <FieldDescription>{t("nameArHint")}</FieldDescription>
          <FieldError errors={[fieldError(form.formState.errors.nameAr)]} />
        </Field>
        <Field>
          <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
          <Input id="email" value={email} disabled readOnly dir="ltr" />
        </Field>
        <Controller
          control={form.control}
          name="currency"
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="currency">{t("currency")}</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="currency" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" className="max-h-72">
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      <span className="w-10 font-mono text-xs text-muted-foreground">{c.code}</span>
                      {currencyNames?.of(c.code) ?? c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription>{t("currencyHint")}</FieldDescription>
            </Field>
          )}
        />
      </FieldGroup>
      <Button type="submit" disabled={pending || !form.formState.isDirty}>
        {pending ? <Loader2 className="animate-spin" /> : null}
        {t("saveChanges")}
      </Button>
    </form>
  );
}
