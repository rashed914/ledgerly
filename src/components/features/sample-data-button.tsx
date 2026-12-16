"use client";

import { Database, Loader2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { loadSampleData } from "@/server/actions/settings";

export function SampleDataButton({ variant = "outline" }: { variant?: "default" | "outline" }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant={variant}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await loadSampleData();
          if (result.ok) toast.success(result.message);
          else toast.error(result.error);
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <Database />}
      {pending ? "Loading sample data…" : "Load sample data"}
    </Button>
  );
}
