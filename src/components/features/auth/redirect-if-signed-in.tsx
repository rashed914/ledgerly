import { redirect } from "next/navigation";

import { getSession } from "@/server/session";

export async function RedirectIfSignedIn() {
  const session = await getSession();
  if (session) redirect("/dashboard");
  return null;
}
