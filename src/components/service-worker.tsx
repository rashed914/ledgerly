"use client";

import { useEffect } from "react";

/** Registers the service worker that makes the app installable on phones. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Installing is optional; the site works the same without it.
    });
  }, []);
  return null;
}
