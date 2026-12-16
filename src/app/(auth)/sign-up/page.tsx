import type { Metadata } from "next";
import { Suspense } from "react";

import { SignUpForm } from "@/components/features/auth/auth-forms";
import { RedirectIfSignedIn } from "@/components/features/auth/redirect-if-signed-in";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage() {
  return (
    <div className="space-y-8">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
        <p className="text-sm text-muted-foreground">Free, private, and ready in under a minute.</p>
      </div>
      <SignUpForm />
    </div>
  );
}
