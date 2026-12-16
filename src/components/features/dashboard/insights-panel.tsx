import { AlertOctagon, AlertTriangle, CheckCircle2, Info, Sparkles } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Insight, InsightSeverity } from "@/lib/analytics";

const SEVERITY: Record<
  InsightSeverity,
  { label: string; icon: typeof Info; className: string; iconClass: string }
> = {
  critical: {
    label: "Alert",
    icon: AlertOctagon,
    className: "border-status-critical/30 bg-status-critical/5",
    iconClass: "text-status-critical",
  },
  warning: {
    label: "Heads up",
    icon: AlertTriangle,
    className: "border-status-warning/40 bg-status-warning/5",
    iconClass: "text-[#b97f00] dark:text-status-warning",
  },
  info: {
    label: "Notice",
    icon: Info,
    className: "border-income/25 bg-income/5",
    iconClass: "text-income",
  },
  positive: {
    label: "Good news",
    icon: CheckCircle2,
    className: "border-status-good/30 bg-status-good/5",
    iconClass: "text-positive",
  },
};

export function InsightList({ insights, limit }: { insights: Insight[]; limit?: number }) {
  const shown = limit ? insights.slice(0, limit) : insights;
  return (
    <ul className="space-y-2.5">
      {shown.map((insight) => {
        const s = SEVERITY[insight.severity];
        return (
          <li key={insight.id} className={cn("flex gap-3 rounded-lg border p-3", s.className)}>
            <s.icon className={cn("mt-0.5 size-4 shrink-0", s.iconClass)} aria-hidden="true" />
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium">
                <span className="sr-only">{s.label}: </span>
                {insight.title}
              </p>
              <p className="text-sm text-muted-foreground">{insight.message}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function InsightsPanel({ insights }: { insights: Insight[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" aria-hidden="true" />
          Smart alerts
        </CardTitle>
        <CardDescription>Unusual activity compared with your recent months.</CardDescription>
        {insights.length > 4 ? (
          <CardAction>
            <Link
              href="/reports#insights"
              className="text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>
        {insights.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-8 text-center">
            <CheckCircle2 className="size-6 text-positive" aria-hidden="true" />
            <p className="text-sm font-medium">All clear</p>
            <p className="max-w-60 text-sm text-muted-foreground">
              Nothing unusual yet. Alerts appear once you have a month or two of history.
            </p>
          </div>
        ) : (
          <InsightList insights={insights} limit={4} />
        )}
      </CardContent>
    </Card>
  );
}
