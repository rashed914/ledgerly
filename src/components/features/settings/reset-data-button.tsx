"use client";

import { RotateCcw } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resetData } from "@/server/actions/settings";

export function ResetDataButton() {
  const [pending, startTransition] = useTransition();
  const [confirmText, setConfirmText] = useState("");
  return (
    <AlertDialog onOpenChange={() => setConfirmText("")}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">
          <RotateCcw /> Reset all data
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset all financial data?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes every transaction, budget and custom category, then restores
            the default categories. Your account stays active. This can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <label htmlFor="confirm-reset" className="text-sm">
            Type <span className="font-mono font-semibold">RESET</span> to confirm
          </label>
          <Input
            id="confirm-reset"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            autoComplete="off"
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending || confirmText !== "RESET"}
            onClick={(e) => {
              e.preventDefault();
              startTransition(async () => {
                const result = await resetData();
                if (result.ok) toast.success(result.message);
                else toast.error(result.error);
              });
            }}
          >
            {pending ? "Resetting…" : "Reset data"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
