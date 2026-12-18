import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { SampleDataButton } from "@/components/features/sample-data-button";
import { ProfileForm } from "@/components/features/settings/profile-form";
import { ResetDataButton } from "@/components/features/settings/reset-data-button";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");
  return { title: t("title") };
}

export default async function SettingsPage() {
  const t = await getTranslations("settings");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const user = await requireUser();
  const t = await getTranslations("settings");
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t("profile")}</CardTitle>
          <CardDescription>{t("profileDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            name={user.name}
            nameAr={user.nameAr}
            email={user.email}
            currency={user.currency}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("data")}</CardTitle>
          <CardDescription>{t("dataDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">{t("sampleTitle")}</p>
              <p className="text-sm text-muted-foreground">{t("sampleBody")}</p>
            </div>
            <SampleDataButton />
          </div>
          <Separator />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-negative">{t("resetTitle")}</p>
              <p className="text-sm text-muted-foreground">{t("resetBody")}</p>
            </div>
            <ResetDataButton />
          </div>
        </CardContent>
      </Card>
    </>
  );
}
