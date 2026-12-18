import { getSessionCookie } from "better-auth/cookies";
import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";

import { routing } from "@/i18n/routing";
import { auth } from "@/lib/auth";
import { applySetCookies } from "@/lib/set-cookie";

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
/** The cookie holding the cached session (Better Auth may split it in parts). */
const SESSION_CACHE_COOKIE = /(?:^|;\s*)(?:__Secure-)?better-auth\.session_data(?:\.\d+)?=/;

function signInRedirect(request: NextRequest, prefix: string | undefined, path: string) {
  const signIn = prefix && prefix !== routing.defaultLocale ? `/${prefix}/sign-in` : "/sign-in";
  const url = new URL(signIn, request.url);
  url.searchParams.set("next", path + request.nextUrl.search);
  return NextResponse.redirect(url);
}

/**
 * 1. Optimistic route protection based on the presence of a session cookie.
 *    It only keeps signed-out visitors away from app pages; every page and
 *    server action still verifies the session.
 * 2. Session cache refresh: the signed-in user is cached in a cookie for a few
 *    minutes (see lib/auth). Pages can't write cookies, so when that cache has
 *    expired the proxy looks the session up once, renews the cookie and passes
 *    it on to the page, which then needs no database lookup of its own.
 * 3. Locale routing: English is served without a prefix, Arabic under /ar.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const prefix = pathname.match(LOCALE_PREFIX)?.[1];
  const path = prefix ? pathname.slice(prefix.length + 1) || "/" : pathname;

  const isProtected = PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));
  if (!isProtected) return handleI18nRouting(request);
  if (!getSessionCookie(request)) return signInRedirect(request, prefix, path);

  const cookieHeader = request.headers.get("cookie") ?? "";
  if (SESSION_CACHE_COOKIE.test(cookieHeader)) return handleI18nRouting(request);

  let response: Response;
  try {
    response = await auth.api.getSession({ headers: request.headers, asResponse: true });
  } catch {
    // The database is unreachable: let the page render its own error message.
    return handleI18nRouting(request);
  }
  const setCookies = response.headers.getSetCookie();
  const session: unknown = await response.json().catch(() => null);

  if (!session) {
    const redirect = signInRedirect(request, prefix, path);
    for (const cookie of setCookies) redirect.headers.append("set-cookie", cookie);
    return redirect;
  }

  const headers = new Headers(request.headers);
  headers.set("cookie", applySetCookies(cookieHeader, setCookies));
  const result = handleI18nRouting(new NextRequest(request, { headers }));
  for (const cookie of setCookies) result.headers.append("set-cookie", cookie);
  return result;
}

export const config = {
  // Everything except API routes, Next.js internals and files with an extension.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
