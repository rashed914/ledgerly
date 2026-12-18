import { AlertOctagon, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "cn";
import { useTranslations } from "next-intl";

/** Progress bar with a status icon + label so state never relies on color alone. */
export function BudgetMeter({
  spent,
  budget,
  projected,
  showProjection = false,
}: {
  spent: number;
  budget: number;
  projected?: number;
  showProjection?: boolean;
}) {
  const ratio = budget > 0 ? spent / budget : 0;
  const projectedRatio = budget > 0 && projected ? projected / budget : 0;
  const status = ratio > 1 ? "over" : ratio >= 0.9 || projectedRatio > 1 ? "risk" : "ok";
  const bar =
    status === "over"
      ? "bg-status-critical"
      : status === "risk"
        ? "bg-status-warning"
        : "bg-status-good";

  return (
    <div className="space-y-1.5">
      <div
        className="relative h-2 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(Math.min(ratio, 1) * 100)}
      >
        {showProjection && projectedRatio > ratio ? (
          <div
            className={cn("absolute inset-y-0 start-0 rounded-full opacity-25", bar)}
            style={{ width: `${Math.min(projectedRatio, 1) * 100}%` }}
          />
        ) : null}
        <div
          className={cn("absolute inset-y-0 start-0 rounded-full", bar)}
          style={{ width: `${Math.min(ratio, 1) * 100}%` }}
        />
      </div>
      <BudgetStatus status={status} />
    </div>
  );
}

export function BudgetStatus({ status }: { status: "over" | "risk" | "ok" }) {
  const t = useTranslations("cards");
  if (status === "over")
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-negative">
        <AlertOctagon className="size-3.5" aria-hidden="true" /> {t("over")}
      </span>
    );
  if (status === "risk")
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-[#9a6a00] dark:text-status-warning">
        <AlertTriangle className="size-3.5" aria-hidden="true" /> {t("risk")}
      </span>
    );
  return (
    <span className="flex items-center gap-1 text-xs font-medium text-positive">
      <CheckCircle2 className="size-3.5" aria-hidden="true" /> {t("ok")}
    </span>
  );
}
