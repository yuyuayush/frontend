"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function RouteError({ error, reset }) {
  useEffect(() => {
    Sentry.captureException(error, {
      tags: {
        errorBoundary: "app-route-error",
      },
    });
  }, [error]);

  return (
    <main className="container">
      <section className="card" style={{ borderColor: "#ef4444" }}>
        <h2>
          React Render Error Caught by Error Boundary
          <span className="badge err">SENT TO SENTRY</span>
        </h2>
        <p className="muted">
          This fallback UI comes from <code>src/app/error.js</code>. A React
          render crash happened, Next.js caught it before the whole tab went
          blank, and <code>Sentry.captureException(error)</code> reported it.
        </p>
        <pre className="pre" style={{ color: "#fca5a5" }}>
          {error?.name || "Error"}: {error?.message || "Unknown render error"}
        </pre>
        <div className="row" style={{ marginTop: "1rem" }}>
          <button type="button" className="btn" onClick={() => reset()}>
            Recover &amp; Reset UI
          </button>
        </div>
      </section>
    </main>
  );
}
