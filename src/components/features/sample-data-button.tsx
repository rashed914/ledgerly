"use client";

import { Database, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useToastMessage } from "@/i18n/use-toast-message";
import { loadSampleData } from "@/server/actions/settings";

export function SampleDataButton({ variant = "outline" }: { variant?: "default" | "outline" }) {
  const t = useTranslations("settings");
  const toastMessage = useToastMessage();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant={variant}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await loadSampleData();
          if (result.ok) toast.success(toastMessage(result.message, result.values));
          else toast.error(toastMessage(result.error));
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <Database />}
      {pending ? t("loadingSample") : t("loadSample")}
    </Button>
  );
}
