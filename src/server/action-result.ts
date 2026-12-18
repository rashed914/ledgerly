import { z } from "zod";

import type { Messages } from "next-intl";

/** A key in the "toasts" message namespace; the client translates it. */
export type ToastKey = keyof Messages["toasts"];
export type ToastValues = Record<string, string | number>;

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: ToastKey; values?: ToastValues }
  | { ok: false; error: ToastKey; fieldErrors?: Record<string, string[]> };

export function validationError(error: z.ZodError): ActionResult<never> {
  return {
    ok: false,
    error: "fixFields",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[]>,
  };
}

export function failure(error: ToastKey): ActionResult<never> {
  return { ok: false, error };
}
