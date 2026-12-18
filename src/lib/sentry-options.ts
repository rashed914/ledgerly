/**
 * Shared Sentry settings. Only errors are sent (no performance tracing, no
 * session replays and no personal data), which keeps usage well inside the
 * free Developer plan.
 */
export const sentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
  tracesSampleRate: 0,
  sendDefaultPii: false,
  // Stay far below the free plan's monthly error allowance during an outage.
  sampleRate: 1,
  maxBreadcrumbs: 30,
};
