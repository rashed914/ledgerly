import { redirect } from "@/i18n/navigation";
import { currentLocale } from "@/i18n/server";

import { getSession } from "@/server/session";

export async function RedirectIfSignedIn() {
  const session = await getSession();
  if (session) redirect({ href: "/dashboard", locale: await currentLocale() });
  return null;
}
