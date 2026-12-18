import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  // English keeps the original URLs (/dashboard); Arabic lives under /ar.
  localePrefix: "as-needed",
});

export type AppLocale = (typeof routing.locales)[number];

export const LOCALE_LABELS: Record<AppLocale, string> = {
  en: "English",
  ar: "العربية",
};

export function isRtl(locale: string) {
  return locale === "ar";
}

/**
 * BCP 47 tag used with `Intl`. Arabic keeps Western digits, which is the
 * convention in Gulf banking apps and keeps numbers aligned with charts.
 */
export function intlLocale(locale: string) {
  return locale === "ar" ? "ar-u-nu-latn" : "en-US";
}
