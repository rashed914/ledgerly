import { BarChart3, Sparkles, Target } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { AddTransactionButton } from "@/components/features/transactions/add-transaction-button";
import { SampleDataButton } from "@/components/features/sample-data-button";
import { Card, CardContent } from "@/components/ui/card";
import type { CategoryOption } from "@/lib/types";

export async function Welcome({
  name,
  categories,
  currency,
}: {
  name: string;
  categories: CategoryOption[];
  currency: string;
}) {
  const t = await getTranslations("dashboard.welcome");
  const steps = [
    { key: "log", icon: BarChart3 },
    { key: "budget", icon: Target },
    { key: "alerts", icon: Sparkles },
  ] as const;
  return (
    <Card className="overflow-hidden py-0">
      <CardContent className="grid gap-8 p-0 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6 p-6 sm:p-8">
          <div className="space-y-2">
            <p className="text-sm font-medium text-primary">
              {t("hello", { name: name.split(" ")[0] })}
            </p>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h2>
            <p className="text-muted-foreground">{t("body")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <AddTransactionButton
              categories={categories}
              currency={currency}
              label={t("addFirst")}
            />
            <SampleDataButton />
          </div>
        </div>
        <ol className="space-y-5 border-t bg-muted/40 p-6 sm:p-8 lg:border-s lg:border-t-0">
          {steps.map((s, i) => (
            <li key={s.key} className="flex gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <s.icon className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-medium">
                  <span className="text-muted-foreground">{i + 1}.</span>{" "}
                  {t(`steps.${s.key}.title`)}
                </p>
                <p className="text-sm text-muted-foreground">{t(`steps.${s.key}.body`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
