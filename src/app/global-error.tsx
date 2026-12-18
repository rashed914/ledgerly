"use client";

import { useEffect } from "react";

import { reportError } from "@/lib/report-error";

/** Last-resort page if even the main layout fails. Plain HTML, both languages. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    void reportError(error, { digest: error.digest, scope: "global" });
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif",
          textAlign: "center",
        }}
      >
        <main style={{ maxWidth: 380 }}>
          <h1 style={{ fontSize: 20 }}>Something went wrong</h1>
          <p style={{ color: "#63656e" }}>Your data is safe. Please try again in a moment.</p>
          <div dir="rtl" lang="ar">
            <h1 style={{ fontSize: 20 }}>حدث خطأ ما</h1>
            <p style={{ color: "#63656e" }}>بياناتك في أمان. حاول مرة أخرى بعد قليل.</p>
          </div>
          <button
            type="button"
            onClick={() => location.reload()}
            style={{
              marginTop: 16,
              border: 0,
              borderRadius: 10,
              padding: "11px 22px",
              background: "#1e3a8a",
              color: "#fff",
              font: "inherit",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again · إعادة المحاولة
          </button>
        </main>
      </body>
    </html>
  );
}
