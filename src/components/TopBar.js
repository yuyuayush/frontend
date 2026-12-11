"use client";

import { useLabStore } from "../store/useLabStore";

const SENTRY_READY = Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN);

export default function TopBar() {
  const frontendHealth = useLabStore((s) => s.frontendHealth);
  const backendHealth = useLabStore((s) => s.backendHealth);
  const healthError = useLabStore((s) => s.healthError);
  const latencyMs = useLabStore((s) => s.latencyMs);

  const frontendOk = frontendHealth?.status === "ok";
  const backendOk = !healthError && backendHealth?.status === "ok";

  return (
    <nav className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <div className="brand-icon">EC2</div>
          <div>
            <div className="brand-title">
              EC2 Connectivity &amp; Observability Lab
            </div>
            <div className="brand-sub">
              Next.js Frontend + Node.js Backend + Sentry
            </div>
          </div>
        </div>

        <div className="status-pills">
          <span className={`badge ${frontendOk ? "ok" : "warn"}`}>
            <span className={`dot ${frontendOk ? "pulse" : ""}`} />
            Frontend: {frontendOk ? "Online" : "Checking"}
          </span>
          <span
            className={`badge ${
              healthError ? "err" : backendOk ? "ok" : "warn"
            }`}
          >
            <span className={`dot ${backendOk ? "pulse" : ""}`} />
            Backend:{" "}
            {healthError
              ? "Unreachable"
              : backendOk
              ? `${latencyMs ?? "-"} ms`
              : "Checking"}
          </span>
          <span className={`badge ${SENTRY_READY ? "purple" : "warn"}`}>
            <span className="dot" />
            Sentry: {SENTRY_READY ? "DSN Active" : "DSN Not Set"}
          </span>
        </div>
      </div>
    </nav>
  );
}
