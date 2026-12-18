"use client";

import { Download, Ellipsis, Share, SquarePlus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Installing the app on a phone.
 * - Chrome and Edge (Android, Windows, macOS) let a page show their install
 *   prompt, so the button installs in one tap.
 * - iPhone and iPad don't allow that for any website, so the button opens a
 *   short guide to Safari's "Add to Home Screen".
 * Nothing is shown once the app is already installed.
 */

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
type Mode = "prompt" | "ios" | "none";

const DISMISS_KEY = "ledgerly:install-banner-dismissed";

let deferredPrompt: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // we show our own button and banner instead
    deferredPrompt = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installed = true;
    notify();
  });
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isAppleMobile() {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac, but Macs have no touch screen.
  return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function getMode(): Mode {
  if (installed || isStandalone()) return "none";
  if (deferredPrompt) return "prompt";
  if (isAppleMobile()) return "ios";
  return "none";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", listener);
    window.removeEventListener("storage", listener);
  };
}

function useInstallMode() {
  return useSyncExternalStore(subscribe, getMode, () => "none" as const);
}

function useBannerDismissed() {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(DISMISS_KEY) === "1",
    () => true,
  );
}

async function promptInstall() {
  const event = deferredPrompt;
  if (!event) return;
  deferredPrompt = null; // a prompt can only be shown once
  notify();
  await event.prompt();
  const { outcome } = await event.userChoice;
  if (outcome === "accepted") {
    installed = true;
    notify();
  }
}

function useInstall() {
  const mode = useInstallMode();
  const [guideOpen, setGuideOpen] = useState(false);
  const install = () => (mode === "prompt" ? void promptInstall() : setGuideOpen(true));
  const guide = <IosInstallGuide open={guideOpen} onOpenChange={setGuideOpen} />;
  return { mode, install, guide };
}

/** "Install app" button for headers. Hidden where installing isn't possible. */
export function InstallAppButton({ className }: { className?: string }) {
  const t = useTranslations("install");
  const { mode, install, guide } = useInstall();
  if (mode === "none") return null;
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className={cn("gap-1.5", className)}
        onClick={install}
        aria-label={t("button")}
      >
        <Download aria-hidden="true" />
        <span className="max-sm:sr-only">{t("button")}</span>
      </Button>
      {guide}
    </>
  );
}

/** A small invitation at the bottom of the screen on phones, until dismissed. */
export function InstallBanner() {
  const t = useTranslations("install");
  const { mode, install, guide } = useInstall();
  const dismissed = useBannerDismissed();
  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    notify();
  };

  return (
    <>
      {mode !== "none" && !dismissed ? (
        <div
          role="region"
          aria-label={t("bannerTitle")}
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex animate-in items-center gap-3 rounded-2xl border bg-popover p-3 text-popover-foreground shadow-lg duration-300 fade-in slide-in-from-bottom-4 md:hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static icon */}
          <img src="/icons/icon-192.png" alt="" className="size-11 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{t("bannerTitle")}</p>
            <p className="text-xs text-muted-foreground">{t("bannerText")}</p>
          </div>
          <Button
            size="sm"
            onClick={() => {
              install();
              if (mode === "prompt") dismiss();
            }}
          >
            {t("install")}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="-me-1 size-8 shrink-0 text-muted-foreground"
            onClick={dismiss}
            aria-label={t("notNow")}
          >
            <X />
          </Button>
        </div>
      ) : null}
      {guide}
    </>
  );
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border bg-muted px-1.5 py-0.5 align-middle text-xs font-semibold whitespace-nowrap">
      {children}
    </span>
  );
}

function IosInstallGuide({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("install");
  const steps = [
    t.rich("iosStep1", {
      share: (chunks) => (
        <Key>
          <Share className="size-3.5 text-primary" aria-hidden="true" />
          {chunks}
        </Key>
      ),
      more: () => (
        <Key>
          <Ellipsis className="size-3.5" aria-label="⋯" />
        </Key>
      ),
    }),
    t.rich("iosStep2", {
      add: (chunks) => (
        <Key>
          {chunks}
          <SquarePlus className="size-3.5" aria-hidden="true" />
        </Key>
      ),
    }),
    t.rich("iosStep3", { b: (chunks) => <Key>{chunks}</Key> }),
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("iosTitle")}</DialogTitle>
          <DialogDescription>{t("iosDescription")}</DialogDescription>
        </DialogHeader>
        <ol className="space-y-4">
          {steps.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {i + 1}
              </span>
              <p className="pt-0.5 text-sm leading-7">{step}</p>
            </li>
          ))}
        </ol>
        <p className="rounded-lg bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">
          {t("iosOtherApp")}
        </p>
        <DialogFooter>
          <Button className="w-full sm:w-auto" onClick={() => onOpenChange(false)}>
            {t("gotIt")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
