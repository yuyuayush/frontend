"use client";

import { useLabStore } from "../store/useLabStore";

export default function ConnectionModeCard() {
  const mode = useLabStore((s) => s.mode);
  const setMode = useLabStore((s) => s.setMode);
  const directUrl = useLabStore((s) => s.directUrl);
  const setDirectUrl = useLabStore((s) => s.setDirectUrl);
  const checkBackendHealth = useLabStore((s) => s.checkBackendHealth);
  const loadMessages = useLabStore((s) => s.loadMessages);
  const notify = useLabStore((s) => s.notify);

  const curlTarget =
    mode === "proxy"
      ? "curl http://<BACKEND_PRIVATE_IP>:5000/health"
      : `curl ${directUrl.replace(/\/+$/, "")}/health`;

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(curlTarget);
      notify("Copied curl command to clipboard", "ok");
    } catch {
      notify("Could not copy command", "err");
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <h2 className="card-title">Connection Routing Mode</h2>
        <span className="badge accent">
          {mode === "direct" ? "Public Internet + CORS" : "VPC Private IP Proxy"}
        </span>
      </div>

      <div className="segmented">
        <button
          type="button"
          className={`seg-btn ${mode === "direct" ? "active" : ""}`}
          onClick={() => setMode("direct")}
        >
          <span className="seg-title">1. Direct Browser Fetch</span>
          <span className="seg-desc">
            Tests Backend Public IP, Security Group Port 5000 &amp; CORS
          </span>
        </button>
        <button
          type="button"
          className={`seg-btn ${mode === "proxy" ? "active" : ""}`}
          onClick={() => setMode("proxy")}
        >
          <span className="seg-title">2. Next.js Server Proxy (/api/proxy)</span>
          <span className="seg-desc">
            Tests EC2-to-EC2 over VPC Private IP (no public port 5000 needed)
          </span>
        </button>
      </div>

      <div className="path-banner">
        <span>Request Path:</span>
        <span className="path-node">Browser</span>
        <span>→</span>
        {mode === "proxy" ? (
          <>
            <span className="path-node">Frontend EC2 (:3000/api/proxy)</span>
            <span>→</span>
            <span className="path-node">Backend EC2 (BACKEND_INTERNAL_URL)</span>
          </>
        ) : (
          <span className="path-node">{directUrl || "http://localhost:5000"}</span>
        )}
      </div>

      {mode === "direct" ? (
        <div className="row">
          <input
            className="input"
            value={directUrl}
            onChange={(e) => setDirectUrl(e.target.value)}
            placeholder="http://<BACKEND_EC2_PUBLIC_IP>:5000"
          />
          <button
            type="button"
            className="btn"
            onClick={() => {
              checkBackendHealth(false, true);
              loadMessages(false);
            }}
          >
            Test Connection
          </button>
        </div>
      ) : (
        <p className="muted" style={{ margin: 0 }}>
          Server proxy forwards requests from the Next.js server to{" "}
          <code>BACKEND_INTERNAL_URL</code> in <code>frontend/.env.local</code>.
        </p>
      )}

      <div className="cmd-bar">
        <span>{curlTarget}</span>
        <button
          type="button"
          className="btn secondary sm"
          onClick={copyCommand}
        >
          Copy curl
        </button>
      </div>
    </section>
  );
}
