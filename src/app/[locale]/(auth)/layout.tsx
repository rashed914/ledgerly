import { AlertTriangle, TrendingUp } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/logo";
import { Link } from "@/i18n/navigation";
import { formatMoney } from "@/lib/money";

export default async function AuthLayout({ children }: LayoutProps<"/[locale]">) {
  const t = await getTranslations("auth");
  const locale = await getLocale();
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="w-fit">
            <Logo />
          </Link>
          <LanguageSwitcher />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-xs text-muted-foreground">{t("tagline")}</p>
      </div>
      <div className="relative hidden overflow-hidden bg-primary lg:block">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, white 0, transparent 40%), radial-gradient(circle at 80% 70%, white 0, transparent 35%)",
          }}
        />
        <div className="relative flex h-full flex-col justify-center gap-8 p-16 text-primary-foreground">
          <div className="space-y-3">
            <h2 className="max-w-md text-4xl font-semibold tracking-tight text-balance">
              {t("heroTitle")}
            </h2>
            <p className="max-w-md text-primary-foreground/80">{t("heroBody")}</p>
          </div>
          <div className="max-w-sm space-y-3" aria-hidden="true">
            <div className="flex gap-3 rounded-xl bg-background/95 p-4 text-foreground shadow-xl">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#b97f00]" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium">{t("sampleAlertTitle")}</p>
                <p className="text-sm text-muted-foreground">{t("sampleAlertBody")}</p>
              </div>
            </div>
            <div className="ms-8 flex gap-3 rounded-xl bg-background/95 p-4 text-foreground shadow-xl">
              <TrendingUp className="mt-0.5 size-4 shrink-0 text-income" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium">
                  {t("sampleForecastTitle", {
                    amount: formatMoney(3_940_000, "USD", { locale, whole: true }),
                  })}
                </p>
                <p className="text-sm text-muted-foreground">{t("sampleForecastBody")}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
