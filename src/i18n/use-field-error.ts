"use client";

import { useTranslations } from "next-intl";

type Messages = Parameters<ReturnType<typeof useTranslations<"validation">>>[0];

/**
 * Translates validation errors: schema messages are keys into the
 * "validation" namespace (see lib/validations).
 */
export function useFieldError() {
  const t = useTranslations("validation");
  return (error?: { message?: string }) => {
    if (!error?.message) return undefined;
    const key = error.message as Messages;
    return { message: t.has(key) ? t(key) : t("invalid") };
  };
}
