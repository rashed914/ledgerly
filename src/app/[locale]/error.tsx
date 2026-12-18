"use client";

import { ErrorView } from "@/components/error-view";

export default function LocaleError(props: Parameters<typeof ErrorView>[0]) {
  return (
    <main className="px-6">
      <ErrorView {...props} />
    </main>
  );
}
