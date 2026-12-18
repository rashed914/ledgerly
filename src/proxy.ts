import { getSessionCookie } from "better-auth/cookies";
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";

import { routing } from "@/i18n/routing";

const handleI18nRouting = createMiddleware(routing);

const PROTECTED = [
  "/dashboard",
  "/transactions",
  "/budgets",
  "/categories",
  "/reports",
  "/settings",
];
const LOCALE_PREFIX = new RegExp(`^/(${routing.locales.join("|")})(?=/|$)`);

/**
 * 1. Optimistic route protection based on the presence of a session cookie.
 *    It only keeps signed-out visitors away from app pages; every page and
 *    server action still verifies the session against the database.
 * 2. Locale routing: English is served without a prefix, Arabic under /ar.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const prefix = pathname.match(LOCALE_PREFIX)?.[1];
  const path = prefix ? pathname.slice(prefix.length + 1) || "/" : pathname;

  const isProtected = PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));
  if (isProtected && !getSessionCookie(request)) {
    const signIn = prefix && prefix !== routing.defaultLocale ? `/${prefix}/sign-in` : "/sign-in";
    const url = new URL(signIn, request.url);
    url.searchParams.set("next", path + search);
    return NextResponse.redirect(url);
  }

  return handleI18nRouting(request);
}

export const config = {
  // Everything except API routes, Next.js internals and files with an extension.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
