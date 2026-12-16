import { BarChart3, Sparkles, Target } from "lucide-react";

import { AddTransactionButton } from "@/components/features/transactions/add-transaction-button";
import { SampleDataButton } from "@/components/features/sample-data-button";
import { Card, CardContent } from "@/components/ui/card";
import type { CategoryOption } from "@/lib/types";

export function Welcome({
  name,
  categories,
  currency,
}: {
  name: string;
  categories: CategoryOption[];
  currency: string;
}) {
  const steps = [
    {
      icon: BarChart3,
      title: "Log income & expenses",
      body: "Add transactions as they happen, or import a few months of history.",
    },
    {
      icon: Target,
      title: "Set monthly budgets",
      body: "Give each category a limit and watch your progress in real time.",
    },
    {
      icon: Sparkles,
      title: "Get smart alerts",
      body: "We'll flag unusual spending and forecast where your month is heading.",
    },
  ];
  return (
    <Card className="overflow-hidden py-0">
      <CardContent className="grid gap-8 p-0 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6 p-6 sm:p-8">
          <div className="space-y-2">
            <p className="text-sm font-medium text-primary">Welcome, {name.split(" ")[0]} 👋</p>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Let&apos;s get your finances in view.
            </h2>
            <p className="text-muted-foreground">
              Start by adding your first transaction — or explore with six months of realistic
              sample data.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <AddTransactionButton
              categories={categories}
              currency={currency}
              label="Add first transaction"
            />
            <SampleDataButton />
          </div>
        </div>
        <ol className="space-y-5 border-t bg-muted/40 p-6 sm:p-8 lg:border-t-0 lg:border-l">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <s.icon className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-medium">
                  <span className="text-muted-foreground">{i + 1}.</span> {s.title}
                </p>
                <p className="text-sm text-muted-foreground">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
