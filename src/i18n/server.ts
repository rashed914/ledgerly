import "server-only";

import { hasLocale } from "next-intl";
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import * as rootParams from "next/root-params";

import { routing, type AppLocale } from "./routing";

/**
 * The current locale anywhere on the server. Pages and layouts read the
 * [locale] segment; Server Actions (which have no root params) fall back to
 * the locale cookie set by the proxy.
 */
export async function currentLocale(): Promise<AppLocale> {
  try {
    const locale = await rootParams.locale();
    if (hasLocale(routing.locales, locale)) return locale;
  } catch (error) {
    unstable_rethrow(error);
  }
  const cookie = (await cookies()).get("NEXT_LOCALE")?.value;
  return hasLocale(routing.locales, cookie) ? cookie : routing.defaultLocale;
}
