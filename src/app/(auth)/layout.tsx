import { AlertTriangle, TrendingUp } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <Link href="/" className="w-fit">
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-xs text-muted-foreground">Ledgerly · Personal finance, simplified</p>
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
              Know where your money goes — before the month is over.
            </h2>
            <p className="max-w-md text-primary-foreground/80">
              Budgets, forecasts and smart alerts that turn your transactions into decisions.
            </p>
          </div>
          <div className="max-w-sm space-y-3" aria-hidden="true">
            <div className="flex gap-3 rounded-xl bg-background/95 p-4 text-foreground shadow-xl">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#b97f00]" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium">Food &amp; Dining spending up 60%</p>
                <p className="text-sm text-muted-foreground">
                  You spent 60% more on Food &amp; Dining this month than usual.
                </p>
              </div>
            </div>
            <div className="ml-8 flex gap-3 rounded-xl bg-background/95 p-4 text-foreground shadow-xl">
              <TrendingUp className="mt-0.5 size-4 shrink-0 text-income" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium">Projected month-end: $3,940</p>
                <p className="text-sm text-muted-foreground">
                  On pace to finish 8% under your total budget.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
