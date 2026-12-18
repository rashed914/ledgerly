"use client";

import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { usePathname, useRouter } from "@/i18n/navigation";
import { LOCALE_LABELS, type AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/** Switches between English and Arabic, staying on the current page. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const next: AppLocale = locale === "ar" ? "en" : "ar";

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("gap-1.5", className)}
      disabled={pending}
      aria-label={t("switchLanguage")}
      title={t("switchLanguage")}
      onClick={() =>
        startTransition(() => {
          // Keep filters such as ?month= when switching.
          const query = Object.fromEntries(new URLSearchParams(window.location.search));
          router.replace({ pathname, query }, { locale: next });
        })
      }
    >
      <Languages aria-hidden="true" />
      <span lang={next}>{LOCALE_LABELS[next]}</span>
    </Button>
  );
}
