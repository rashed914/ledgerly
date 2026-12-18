"use client";

import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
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
import { useToastMessage } from "@/i18n/use-toast-message";
import { resetData } from "@/server/actions/settings";

export function ResetDataButton() {
  const t = useTranslations("settings");
  const tc = useTranslations("common");
  const toastMessage = useToastMessage();
  const word = t("confirmWord");
  const [pending, startTransition] = useTransition();
  const [confirmText, setConfirmText] = useState("");
  return (
    <AlertDialog onOpenChange={() => setConfirmText("")}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">
          <RotateCcw /> {t("resetTitle")}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("resetDialogTitle")}</AlertDialogTitle>
          <AlertDialogDescription>{t("resetDialogBody")}</AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <label htmlFor="confirm-reset" className="text-sm">
            {t.rich("typeToConfirm", {
              word: () => <span className="font-mono font-semibold">{word}</span>,
            })}
          </label>
          <Input
            id="confirm-reset"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            autoComplete="off"
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{tc("cancel")}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending || confirmText.trim() !== word}
            onClick={(e) => {
              e.preventDefault();
              startTransition(async () => {
                const result = await resetData();
                if (result.ok) toast.success(toastMessage(result.message));
                else toast.error(toastMessage(result.error));
              });
            }}
          >
            {pending ? t("resetting") : t("resetConfirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
