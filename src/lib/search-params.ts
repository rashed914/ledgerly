import { isMonthKey } from "@/lib/dates";

export type RawSearchParams = Record<string, string | string[] | undefined>;

export function getParam(params: RawSearchParams, key: string): string | undefined {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

export function getMonthParam(params: RawSearchParams, fallback: string): string {
  const value = getParam(params, "month");
  return isMonthKey(value) && value <= fallback ? value : fallback;
}
