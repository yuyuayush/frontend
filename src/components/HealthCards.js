"use client";

import { useState } from "react";
import { useLabStore } from "../store/useLabStore";

export default function HealthCards() {
  const [showFrontendJson, setShowFrontendJson] = useState(false);
  const [showBackendJson, setShowBackendJson] = useState(false);

  const frontendHealth = useLabStore((s) => s.frontendHealth);
  const backendHealth = useLabStore((s) => s.backendHealth);
  const backendInfo = useLabStore((s) => s.backendInfo);
  const latencyMs = useLabStore((s) => s.latencyMs);
  const healthError = useLabStore((s) => s.healthError);
  const loadingHealth = useLabStore((s) => s.loadingHealth);
  const checkBackendHealth = useLabStore((s) => s.checkBackendHealth);

  const frontendOk = frontendHealth?.status === "ok";
  const backendOk = !healthError && backendHealth?.status === "ok";

  return (
    <div className="grid-2" style={{ marginBottom: "1.15rem" }}>
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">Frontend EC2 Health</h2>
          <div className="row">
            <span className={`badge ${frontendOk ? "ok" : "warn"}`}>
              {frontendOk ? "HEALTHY" : "CHECKING"}
            </span>
            <button
              type="button"
              className="btn secondary sm"
              onClick={() => setShowFrontendJson((v) => !v)}
            >
              {showFrontendJson ? "Hide JSON" : "Raw JSON"}
            </button>
          </div>
        </div>

        <div className="metrics-grid">
          <div className="metric-tile">
            <div className="metric-label">Hostname</div>
            <div className="metric-value">{frontendHealth?.hostname || "—"}</div>
          </div>
          <div className="metric-tile">
            <div className="metric-label">Uptime</div>
            <div className="metric-value">
              {frontendHealth?.uptimeSeconds != null
                ? `${frontendHealth.uptimeSeconds}s`
                : "—"}
            </div>
          </div>
          <div className="metric-tile">
            <div className="metric-label">Node.js</div>
            <div className="metric-value">{frontendHealth?.nodeVersion || "—"}</div>
          </div>
          <div className="metric-tile">
            <div className="metric-label">Endpoint</div>
            <div className="metric-value">/api/health</div>
          </div>
        </div>

        {showFrontendJson && (
          <pre className="pre">{JSON.stringify(frontendHealth, null, 2)}</pre>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">Backend EC2 Health</h2>
          <div className="row">
            <span
              className={`badge ${
                healthError ? "err" : backendOk ? "ok" : "warn"
              }`}
            >
              {healthError
                ? "UNREACHABLE"
                : backendOk
                ? `OK · ${latencyMs ?? "-"} ms`
                : "IDLE"}
            </span>
            <button
              type="button"
              className="btn secondary sm"
              onClick={() => setShowBackendJson((v) => !v)}
            >
              {showBackendJson ? "Hide JSON" : "Raw JSON"}
            </button>
          </div>
        </div>

        <div className="metrics-grid">
          <div className="metric-tile">
            <div className="metric-label">Hostname</div>
            <div className="metric-value">{backendHealth?.hostname || "—"}</div>
          </div>
          <div className="metric-tile">
            <div className="metric-label">Private IP</div>
            <div className="metric-value">{backendHealth?.privateIp || "—"}</div>
          </div>
          <div className="metric-tile">
            <div className="metric-label">Uptime</div>
            <div className="metric-value">
              {backendHealth?.uptimeSeconds != null
                ? `${backendHealth.uptimeSeconds}s`
                : "—"}
            </div>
          </div>
          <div className="metric-tile">
            <div className="metric-label">Environment</div>
            <div className="metric-value">
              {backendHealth?.environment || "—"}
            </div>
          </div>
        </div>

        <div className="row">
          <button
            type="button"
            className="btn"
            disabled={loadingHealth}
            onClick={() => checkBackendHealth(false, true)}
          >
            {loadingHealth ? "Checking..." : "Ping /health"}
          </button>
          <button
            type="button"
            className="btn secondary"
            disabled={loadingHealth}
            onClick={() => checkBackendHealth(true, true)}
          >
            Inspect /api/info (EC2 Metadata)
          </button>
        </div>

        {healthError && (
          <div className="alert-error">
            <strong>Connection Error:</strong> {healthError}
            <div style={{ marginTop: "0.45rem", fontSize: "0.8rem", opacity: 0.9 }}>
              Checklist: (1) Backend Security Group allows TCP 5000 · (2) Server
              binds to <code>0.0.0.0:5000</code> · (3) <code>CORS_ORIGIN</code>{" "}
              allows this origin
            </div>
          </div>
        )}

        {showBackendJson && backendHealth && !healthError && (
          <pre className="pre">{JSON.stringify(backendHealth, null, 2)}</pre>
        )}

        {backendInfo && (
          <pre className="pre">{JSON.stringify(backendInfo, null, 2)}</pre>
        )}
      </section>
    </div>
  );
}
