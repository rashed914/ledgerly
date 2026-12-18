/**
 * Sends an error to Sentry when NEXT_PUBLIC_SENTRY_DSN is set (free Developer
 * plan), and always logs it. Works on the server and in the browser.
 */
export async function reportError(error: unknown, context?: Record<string, unknown>) {
  console.error(error);
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  try {
    const Sentry = await import("@sentry/nextjs");
    Sentry.captureException(error, context ? { extra: context } : undefined);
  } catch {
    // Reporting must never break the page.
  }
}
