"use client";

import { ThemeProvider } from "next-themes";
import { Direction } from "radix-ui";

import { ServiceWorker } from "@/components/service-worker";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children, dir }: { children: React.ReactNode; dir: "ltr" | "rtl" }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <Direction.Provider dir={dir}>
        <TooltipProvider delayDuration={150}>
          {children}
          <ServiceWorker />
          <Toaster
            position={dir === "rtl" ? "bottom-left" : "bottom-right"}
            dir={dir}
            richColors
            closeButton
          />
        </TooltipProvider>
      </Direction.Provider>
    </ThemeProvider>
  );
}
