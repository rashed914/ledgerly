import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { SignInForm } from "@/components/features/auth/auth-forms";
import { RedirectIfSignedIn } from "@/components/features/auth/redirect-if-signed-in";
import { Skeleton } from "@/components/ui/skeleton";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("signInTitle") };
}

const demo =
  process.env.NEXT_PUBLIC_SHOW_DEMO_LOGIN === "true"
    ? { email: "demo@ledgerly.app", password: "demo-password" }
    : undefined;

export default async function SignInPage() {
  const t = await getTranslations("auth");
  return (
    <div className="space-y-8">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">{t("welcomeBack")}</h1>
        <p className="text-sm text-muted-foreground">{t("signInIntro")}</p>
      </div>
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <SignInForm demo={demo} />
      </Suspense>
    </div>
  );
}
