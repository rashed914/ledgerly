"use client";

import { AlertTriangle, RotateCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { reportError } from "@/lib/report-error";

/**
 * Shown instead of a page that failed to load (for example when the database
 * can't be reached). The rest of the app, such as the menu, keeps working.
 */
export function ErrorView({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errorPage");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    void reportError(error, { digest: error.digest });
  }, [error]);

  return (
    <div
      className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center"
      role="alert"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-negative/10 text-negative">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </span>
      <div className="space-y-1.5">
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          disabled={pending}
          onClick={() =>
            startTransition(() => {
              router.refresh();
              reset();
            })
          }
        >
          <RotateCw className={pending ? "animate-spin" : undefined} /> {t("retry")}
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">{t("home")}</Link>
        </Button>
      </div>
      {error.digest ? (
        <p className="font-mono text-xs text-muted-foreground" dir="ltr">
          {error.digest}
        </p>
      ) : null}
    </div>
  );
}
