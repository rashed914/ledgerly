import "server-only";

import { headers } from "next/headers";
import { cache } from "react";

import { redirect } from "@/i18n/navigation";
import { currentLocale } from "@/i18n/server";
import { auth } from "@/lib/auth";

/**
 * Data Access Layer entry point. Reads and verifies the session for the
 * current request (deduplicated per render with React `cache`).
 */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  currency: string;
};

/** Returns the signed-in user or redirects to the sign-in page. */
export async function requireUser(): Promise<CurrentUser> {
  const session = await getSession();
  if (!session) return redirect({ href: "/sign-in", locale: await currentLocale() });
  const { id, name, email, image } = session.user;
  const currency = (session.user as { currency?: string | null }).currency ?? "USD";
  return { id, name, email, image: image ?? null, currency };
}
