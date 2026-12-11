"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    Sentry.captureException(error, {
      tags: {
        errorBoundary: "global-error",
      },
    });
  }, [error]);

  return (
    <html lang="en">
      <body style={{ background: "#0b1020", color: "#e6ecff", padding: "2rem", fontFamily: "sans-serif" }}>
        <h2>Global Application Error (Caught by global-error.js)</h2>
        <p>{error?.message || "Unexpected root error"}</p>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            padding: "0.6rem 1rem",
            borderRadius: "8px",
            border: "none",
            background: "#4f8cff",
            color: "#fff",
            cursor: "pointer",
          }}
        >
          Reload View
        </button>
      </body>
    </html>
  );
}
