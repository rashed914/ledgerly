"use client";

import { useTranslations } from "next-intl";

import type { ToastKey, ToastValues } from "@/server/action-result";

/** Translates the message key a server action returned for a toast. */
export function useToastMessage() {
  const t = useTranslations("toasts");
  return (key: ToastKey | undefined, values?: ToastValues) =>
    key && t.has(key) ? t(key, values) : t("somethingWentWrong");
}
