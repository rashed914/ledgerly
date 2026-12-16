import type { Metadata } from "next";
import { Suspense } from "react";

import { SampleDataButton } from "@/components/features/sample-data-button";
import { ProfileForm } from "@/components/features/settings/profile-form";
import { ResetDataButton } from "@/components/features/settings/reset-data-button";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Settings" description="Manage your profile, preferences and data." />
      <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const user = await requireUser();
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Your name and display currency.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm name={user.name} email={user.email} currency={user.currency} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data</CardTitle>
          <CardDescription>Explore with sample data, or start over.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">Sample data</p>
              <p className="text-sm text-muted-foreground">
                Fill an empty account with six months of realistic transactions and budgets.
              </p>
            </div>
            <SampleDataButton />
          </div>
          <Separator />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-negative">Reset all data</p>
              <p className="text-sm text-muted-foreground">
                Delete all transactions, budgets and custom categories.
              </p>
            </div>
            <ResetDataButton />
          </div>
        </CardContent>
      </Card>
    </>
  );
}
