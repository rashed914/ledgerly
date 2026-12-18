import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { SignUpForm } from "@/components/features/auth/auth-forms";
import { RedirectIfSignedIn } from "@/components/features/auth/redirect-if-signed-in";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("signUpTitle") };
}

export default async function SignUpPage() {
  const t = await getTranslations("auth");
  return (
    <div className="space-y-8">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">{t("createYourAccount")}</h1>
        <p className="text-sm text-muted-foreground">{t("signUpIntro")}</p>
      </div>
      <SignUpForm />
    </div>
  );
}
