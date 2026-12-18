import "server-only";

import { unstable_rethrow } from "next/navigation";

import { reportError } from "@/lib/report-error";
import { failure, type ActionResult } from "@/server/action-result";

/**
 * Wraps a server action so an unexpected failure (for example the database
 * being unreachable) is reported and shown to the user as a short "try again"
 * message instead of breaking the page. Redirects pass through untouched.
 */
export function safeAction<Args extends unknown[], T>(
  action: (...args: Args) => Promise<ActionResult<T>>,
): (...args: Args) => Promise<ActionResult<T>> {
  return async (...args) => {
    try {
      return await action(...args);
    } catch (error) {
      unstable_rethrow(error);
      await reportError(error, { action: action.name });
      return failure("serviceUnavailable");
    }
  };
}
