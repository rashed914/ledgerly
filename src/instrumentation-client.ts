import { sentryOptions } from "@/lib/sentry-options";

// Loads Sentry in the browser only when a DSN is configured, so visitors don't
// download it otherwise.
if (sentryOptions.dsn) {
  void import("@sentry/nextjs").then((Sentry) => Sentry.init(sentryOptions));
}
