"use client";

import { useState } from "react";
import apiClient, { buildApiUrl } from "../lib/apiClient";
import { useLabStore } from "../store/useLabStore";
import {
  captureError,
  captureWarning,
  log,
  setMonitoringUser,
  traceAsync,
  trackBreadcrumb,
} from "../lib/monitoring";

const SENTRY_CONFIGURED = Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN);

const ERROR_SCENARIOS = [
  {
    id: "handled-type-error",
    title: "1. Handled TypeError (try/catch)",
    badge: "captureException",
    frontendBehavior:
      "Runs JSON.parse / property access on null inside try/catch. Page stays alive and catches the error cleanly.",
    sentryBehavior:
      "Appears as a TypeError with tag `errorType: handled`, custom `extra` context (mode & apiUrl), and stack trace.",
  },
  {
    id: "unhandled-async-error",
    title: "2. Unhandled Client Error (setTimeout throw)",
    badge: "Global Listener",
    frontendBehavior:
      "Throws an uncaught ReferenceError inside an async callback. Check your browser DevTools Console to see the red uncaught error.",
    sentryBehavior:
      "Captured automatically by Sentry's window.onerror listener without any try/catch wrapper.",
  },
  {
    id: "react-render-crash",
    title: "3. React Render Crash (Error Boundary)",
    badge: "error.js",
    frontendBehavior:
      "Sets state that tries to read `.toUpperCase()` on `undefined` during render. Next.js catches it with `src/app/error.js` and shows a Recover button.",
    sentryBehavior:
      "Reported from the Error Boundary with tag `errorBoundary: app-route-error` and React component stack.",
  },
  {
    id: "network-api-failure",
    title: "4. Axios Interceptor Error (404/Network)",
    badge: "Axios Interceptor",
    frontendBehavior:
      "Calls `apiClient.get('/api/does-not-exist-404')` with NO manual `Sentry.captureException` here — handled centrally by `src/lib/apiClient.js`.",
    sentryBehavior:
      "Captured automatically by the Axios response interceptor with `layer: axios-interceptor`, HTTP status tag, and request breadcrumbs.",
  },
  {
    id: "server-route-error",
    title: "5. Next.js Server-Side Error (API Route)",
    badge: "Server / EC2",
    frontendBehavior:
      "Calls `/api/sentry-test-error` on the Frontend EC2 server, which throws and returns HTTP 500.",
    sentryBehavior:
      "Captured on the Node.js server side with tag `layer: nextjs-server` (proves server-side Sentry works too).",
  },
  {
    id: "custom-message-user",
    title: "6. Custom Warning + User Context",
    badge: "captureMessage",
    frontendBehavior:
      "Attaches a test user (`Sentry.setUser`) and sends a non-crash warning event using `Sentry.captureMessage`.",
    sentryBehavior:
      "Appears as a `warning` level event with User ID/email attached instead of an unhandled crash.",
  },
  {
    id: "slow-api-trace",
    title: "7. Slow API Call (3s Performance Trace)",
    badge: "Performance",
    frontendBehavior:
      "Calls `/api/slow?ms=3000` on the backend inside `Sentry.startSpan(...)` and measures total duration.",
    sentryBehavior:
      "Appears in Sentry's Performance / Traces tab (not Issues) showing the 3-second HTTP span.",
  },
  {
    id: "structured-logs",
    title: "8. Structured Sentry Logs (Best Practices)",
    badge: "Sentry.logger",
    frontendBehavior:
      "Emits `log.info`, `log.warn` (with `log.fmt`), and `log.error` with structured attributes & PII scrubbing.",
    sentryBehavior:
      "Appears in Sentry -> Explore -> Logs with searchable attributes and `[Filtered]` sensitive keys.",
  },
];

export default function SentryErrorLab() {
  const [shouldCrashRender, setShouldCrashRender] = useState(false);

  const mode = useLabStore((s) => s.mode);
  const directUrl = useLabStore((s) => s.directUrl);
  const eventLog = useLabStore((s) => s.sentryEvents);
  const pushLog = useLabStore((s) => s.pushSentryEvent);
  const clearSentryEvents = useLabStore((s) => s.clearSentryEvents);
  const notify = useLabStore((s) => s.notify);

  // Scenario 3: Deliberate render-time crash caught by src/app/error.js
  if (shouldCrashRender) {
    const brokenObject = undefined;
    return <div>{brokenObject.nonExistentProperty.toUpperCase()}</div>;
  }

  async function copyEventId(id) {
    if (!id) return;
    try {
      await navigator.clipboard.writeText(id);
      notify(`Copied Sentry Event ID: ${id}`, "ok");
    } catch {
      notify("Could not copy to clipboard", "err");
    }
  }

  async function runScenario(id) {
    if (id === "handled-type-error") {
      try {
        const userPayload = null;
        // Deliberate TypeError: reading property of null
        // eslint-disable-next-line no-unused-vars
        const name = userPayload.profile.displayName;
      } catch (err) {
        const eventId = captureError(err, {
          tags: {
            errorType: "handled",
            connectionMode: mode,
          },
          extra: {
            directUrl,
            explanation: "Caught in try/catch and sent via monitoring.captureError",
          },
        });
        pushLog({
          scenario: "1. Handled TypeError",
          detail: `${err.name}: ${err.message}`,
          eventId,
        });
      }
      return;
    }

    if (id === "unhandled-async-error") {
      pushLog({
        scenario: "2. Unhandled Client Error",
        detail:
          "Scheduled uncaught Error via setTimeout (check DevTools Console & Sentry Issues).",
        eventId: "auto-captured",
      });
      setTimeout(() => {
        throw new Error(
          "Uncaught Frontend Error: Simulated unhandled async crash for Sentry"
        );
      }, 50);
      return;
    }

    if (id === "react-render-crash") {
      setShouldCrashRender(true);
      return;
    }

    if (id === "network-api-failure") {
      const targetUrl = buildApiUrl(mode, directUrl, "api/does-not-exist-404");

      try {
        await apiClient.get(targetUrl);
      } catch (err) {
        pushLog({
          scenario: "4. Axios Interceptor Error",
          detail: err instanceof Error ? err.message : String(err),
          eventId: err?.sentryEventId,
        });
      }
      return;
    }

    if (id === "server-route-error") {
      try {
        await apiClient.get("/api/sentry-test-error");
      } catch (err) {
        const data = err?.cause?.response?.data;
        pushLog({
          scenario: "5. Next.js Server-Side Error",
          detail: `HTTP ${err?.status || 500} — ${data?.error || err.message}`,
          eventId: data?.sentryEventId || err?.sentryEventId,
        });
      }
      return;
    }

    if (id === "custom-message-user") {
      setMonitoringUser({
        id: "ec2-learner-01",
        username: "ec2-tester",
        email: "learner@example.com",
      });

      trackBreadcrumb({
        category: "ui.action",
        message: "User clicked Custom Warning button in Sentry Error Lab",
        level: "info",
      });

      const eventId = captureWarning(
        "Custom Warning: EC2 Learner tested Sentry user context & breadcrumbs",
        {
          tags: { feature: "sentry-error-lab", connectionMode: mode },
        }
      );

      pushLog({
        scenario: "6. Custom Warning + User Context",
        detail: "Sent warning message with user id='ec2-learner-01'.",
        eventId,
      });
      return;
    }

    if (id === "slow-api-trace") {
      const targetUrl = buildApiUrl(mode, directUrl, "api/slow?ms=3000");
      const start = performance.now();
      try {
        await traceAsync(
          "Test Slow EC2 API Call",
          "ui.action.slow_api",
          async () => {
            await apiClient.get(targetUrl);
          }
        );
        const elapsed = Math.round(performance.now() - start);
        pushLog({
          scenario: "7. Slow API Call",
          detail: `Completed in ${elapsed}ms (check Sentry -> Performance / Traces).`,
          eventId: "performance-span",
        });
      } catch (err) {
        pushLog({
          scenario: "7. Slow API Call",
          detail: err instanceof Error ? err.message : String(err),
          eventId: err?.sentryEventId,
        });
      }
      return;
    }

    if (id === "structured-logs") {
      // 1. Info log with structured searchable attributes
      log.info("EC2 lab health audit started", {
        connectionMode: mode,
        directUrl,
      });

      // 2. Warn log using log.fmt so Sentry groups dynamic values cleanly
      log.warn(log.fmt`High latency threshold check in ${mode} mode`, {
        thresholdMs: 2000,
        // Demonstrates beforeSendLog scrubbing sensitive attributes automatically
        apiToken: "super-secret-demo-token",
      });

      // 3. Error log for operational visibility without throwing an exception
      log.error("Simulated structured error log from SentryErrorLab", {
        feature: "sentry-logging",
        connectionMode: mode,
      });

      pushLog({
        scenario: "8. Structured Sentry Logs",
        detail:
          "Sent info, warn (with log.fmt + scrubbed apiToken), and error logs to Sentry -> Explore -> Logs.",
        eventId: "sentry-logs",
      });
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <h2 className="card-title">Sentry Error Lab (Frontend &amp; Server Testing)</h2>
        <span className={`badge ${SENTRY_CONFIGURED ? "ok" : "warn"}`}>
          <span className="dot" />
          {SENTRY_CONFIGURED ? "SENTRY DSN CONFIGURED" : "DSN NOT SET"}
        </span>
      </div>

      {!SENTRY_CONFIGURED && (
        <p className="muted" style={{ marginTop: 0, marginBottom: "1rem" }}>
          Add <code>NEXT_PUBLIC_SENTRY_DSN</code> and <code>SENTRY_DSN</code> in{" "}
          <code>frontend/.env.local</code>, then restart/rebuild to send events
          to your Sentry project. All buttons below still demonstrate the frontend behavior.
        </p>
      )}

      <div className="sentry-grid">
        {ERROR_SCENARIOS.map((item) => (
          <div key={item.id} className="sentry-item">
            <div>
              <div className="sentry-item-head">
                <strong>{item.title}</strong>
                <span className="badge purple">{item.badge}</span>
              </div>
              <p className="sentry-detail">
                <strong>Frontend:</strong> {item.frontendBehavior}
              </p>
              <p className="sentry-detail" style={{ marginBottom: "0.85rem" }}>
                <strong>In Sentry:</strong> {item.sentryBehavior}
              </p>
            </div>
            <button
              type="button"
              className="btn danger sm"
              onClick={() => runScenario(item.id)}
            >
              Trigger {item.title.split(".")[0]}
            </button>
          </div>
        ))}
      </div>

      {eventLog.length > 0 && (
        <div style={{ marginTop: "1.15rem" }}>
          <div className="card-header" style={{ marginBottom: "0.6rem" }}>
            <strong style={{ fontSize: "0.92rem" }}>
              Recent Triggered Events (Local Log)
            </strong>
            <button
              type="button"
              className="btn secondary sm"
              onClick={clearSentryEvents}
            >
              Clear Log
            </button>
          </div>
          <ul className="msg-list" style={{ marginTop: 0 }}>
            {eventLog.map((ev, idx) => (
              <li key={`${ev.time}-${idx}`} className="msg-item">
                <div className="msg-meta">
                  <span>
                    <strong style={{ color: "var(--text)" }}>{ev.scenario}</strong> ·
                    Sentry Event ID:{" "}
                    <code>{ev.eventId || "disabled (no DSN)"}</code>
                    {ev.eventId && ev.eventId !== "auto-captured" && ev.eventId !== "fetch-failed" && (
                      <button
                        type="button"
                        className="btn secondary sm"
                        style={{ marginLeft: "0.45rem", padding: "0.15rem 0.45rem", fontSize: "0.7rem" }}
                        onClick={() => copyEventId(ev.eventId)}
                      >
                        Copy ID
                      </button>
                    )}
                  </span>
                  <span>{ev.time}</span>
                </div>
                <div style={{ fontSize: "0.86rem", color: "#fca5a5" }}>
                  {ev.detail}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
