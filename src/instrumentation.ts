import type { Instrumentation } from "next";

import { sentryOptions } from "@/lib/sentry-options";

/** Starts Sentry on the server, only when a DSN is configured. */
export async function register() {
  if (!sentryOptions.dsn) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.init(sentryOptions);
}

/** Reports errors thrown while rendering pages, actions and API routes. */
export const onRequestError: Instrumentation.onRequestError = async (...args) => {
  if (!sentryOptions.dsn) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureRequestError(...args);
};
