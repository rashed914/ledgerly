import "server-only";

import { cookies, headers } from "next/headers";
import { cache } from "react";

import { redirect } from "@/i18n/navigation";
import { currentLocale } from "@/i18n/server";
import { toArabicName } from "@/lib/arabic-name";
import { auth } from "@/lib/auth";

/**
 * Data Access Layer entry point. Reads and verifies the session for the
 * current request (deduplicated per render with React `cache`).
 */
export const getSession = cache(async () => {
  // Use the current cookies rather than the raw request header: after a server
  // action updates the cached session (e.g. a new name), the page re-rendered
  // in the same response must already see it.
  const requestHeaders = new Headers(await headers());
  const cookieStore = (await cookies()).toString();
  if (cookieStore) requestHeaders.set("cookie", cookieStore);
  return auth.api.getSession({ headers: requestHeaders });
});

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  currency: string;
  /** The name as shown in the current language (Arabic script in Arabic). */
  displayName: string;
  nameAr: string | null;
};

/** Returns the signed-in user or redirects to the sign-in page. */
export async function requireUser(): Promise<CurrentUser> {
  const session = await getSession();
  if (!session) return redirect({ href: "/sign-in", locale: await currentLocale() });
  const { id, name, email, image } = session.user;
  const extra = session.user as { currency?: string | null; nameAr?: string | null };
  const nameAr = extra.nameAr?.trim() || null;
  const displayName = (await currentLocale()) === "ar" ? (nameAr ?? toArabicName(name)) : name;
  return {
    id,
    name,
    email,
    image: image ?? null,
    currency: extra.currency ?? "USD",
    displayName,
    nameAr,
  };
}
