"use client";

import { useEffect, useState } from "react";

const DEFAULT_PUBLIC_API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function HomePage() {
  const [frontendHealth, setFrontendHealth] = useState(null);
  const [mode, setMode] = useState("direct"); // "direct" | "proxy"
  const [directUrl, setDirectUrl] = useState(DEFAULT_PUBLIC_API);

  const [backendHealth, setBackendHealth] = useState(null);
  const [backendInfo, setBackendInfo] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);
  const [healthError, setHealthError] = useState(null);
  const [loadingHealth, setLoadingHealth] = useState(false);

  const [messages, setMessages] = useState([]);
  const [author, setAuthor] = useState("EC2 Learner");
  const [text, setText] = useState("");
  const [msgError, setMsgError] = useState(null);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  function buildEndpoint(path) {
    const cleanPath = path.replace(/^\/+/, "");
    if (mode === "proxy") {
      return `/api/proxy/${cleanPath}`;
    }
    return `${directUrl.replace(/\/+$/, "")}/${cleanPath}`;
  }

  async function checkFrontendHealth() {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const data = await res.json();
      setFrontendHealth(data);
    } catch (err) {
      setFrontendHealth({ status: "error", error: String(err) });
    }
  }

  async function checkBackendHealth(includeInfo = false) {
    setLoadingHealth(true);
    setHealthError(null);
    const start = performance.now();
    try {
      const target = buildEndpoint(includeInfo ? "api/info" : "health");
      const res = await fetch(target, { cache: "no-store" });
      const elapsed = Math.round(performance.now() - start);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setLatencyMs(elapsed);
      if (includeInfo) {
        setBackendInfo(data);
      } else {
        setBackendHealth(data);
      }
    } catch (err) {
      setLatencyMs(null);
      setHealthError(
        err instanceof Error ? err.message : "Failed to connect to backend"
      );
    } finally {
      setLoadingHealth(false);
    }
  }

  async function loadMessages() {
    setLoadingMsgs(true);
    setMsgError(null);
    try {
      const res = await fetch(buildEndpoint("api/messages"), {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setMessages(data.messages || []);
    } catch (err) {
      setMsgError(
        err instanceof Error ? err.message : "Failed to load messages"
      );
    } finally {
      setLoadingMsgs(false);
    }
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setMsgError(null);
    try {
      const res = await fetch(buildEndpoint("api/messages"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author, text }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setText("");
      await loadMessages();
    } catch (err) {
      setMsgError(
        err instanceof Error ? err.message : "Failed to send message"
      );
    }
  }

  async function handleClearMessages() {
    setMsgError(null);
    try {
      const res = await fetch(buildEndpoint("api/messages"), {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await loadMessages();
    } catch (err) {
      setMsgError(err instanceof Error ? err.message : "Failed to clear");
    }
  }

  useEffect(() => {
    checkFrontendHealth();
    checkBackendHealth(false);
    loadMessages();
  }, [mode]);

  return (
    <main className="container">
      <header className="header">
        <h1>EC2 Multi-Server Connectivity Lab</h1>
        <p>
          Test how your <strong>Next.js Frontend EC2</strong> connects to your{" "}
          <strong>Node.js Backend EC2</strong> via Public IP (Direct) or VPC
          Private IP (Server Proxy).
        </p>
      </header>

      <section className="card">
        <h2>
          Connection Mode
          <span className="badge">
            {mode === "direct" ? "Browser -> Backend EC2" : "Next.js Server -> Backend EC2"}
          </span>
        </h2>

        <div className="mode-tabs">
          <button
            type="button"
            className={`tab ${mode === "direct" ? "active" : ""}`}
            onClick={() => setMode("direct")}
          >
            1. Direct Browser Fetch (Tests Public IP + CORS + SG Port 5000)
          </button>
          <button
            type="button"
            className={`tab ${mode === "proxy" ? "active" : ""}`}
            onClick={() => setMode("proxy")}
          >
            2. Next.js Server Proxy (Tests VPC Private IP / Internal SG)
          </button>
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
                checkBackendHealth(false);
                loadMessages();
              }}
            >
              Test This URL
            </button>
          </div>
        ) : (
          <p className="muted">
            Requests go to <code>/api/proxy/*</code> on the Frontend EC2, which
            forwards them to <code>BACKEND_INTERNAL_URL</code> (set this to your
            Backend EC2&apos;s <strong>Private IP</strong> in{" "}
            <code>.env.local</code>).
          </p>
        )}
      </section>

      <div className="grid">
        <section className="card">
          <h2>
            Frontend EC2 Health
            <span
              className={`badge ${
                frontendHealth?.status === "ok" ? "ok" : "err"
              }`}
            >
              {frontendHealth?.status === "ok" ? "ONLINE" : "CHECKING"}
            </span>
          </h2>
          <p className="muted">Endpoint: <code>/api/health</code></p>
          <pre className="pre">
            {JSON.stringify(frontendHealth, null, 2)}
          </pre>
        </section>

        <section className="card">
          <h2>
            Backend EC2 Health
            <span
              className={`badge ${
                healthError ? "err" : backendHealth?.status === "ok" ? "ok" : ""
              }`}
            >
              {healthError
                ? "UNREACHABLE"
                : backendHealth?.status === "ok"
                ? `OK (${latencyMs ?? "-"} ms)`
                : "IDLE"}
            </span>
          </h2>

          <div className="row">
            <button
              type="button"
              className="btn"
              disabled={loadingHealth}
              onClick={() => checkBackendHealth(false)}
            >
              {loadingHealth ? "Checking..." : "Check /health"}
            </button>
            <button
              type="button"
              className="btn secondary"
              disabled={loadingHealth}
              onClick={() => checkBackendHealth(true)}
            >
              Fetch /api/info (EC2 Metadata)
            </button>
          </div>

          {healthError && (
            <pre className="pre" style={{ color: "#fca5a5" }}>
              Error: {healthError}
              {"\n\n"}Tip: If using Direct mode on EC2, check:
              {"\n"}1. Backend Security Group allows Inbound TCP 5000
              {"\n"}2. Backend is running on 0.0.0.0:5000
              {"\n"}3. Backend CORS_ORIGIN allows this frontend origin
            </pre>
          )}

          {backendHealth && !healthError && (
            <pre className="pre">
              {JSON.stringify(backendHealth, null, 2)}
            </pre>
          )}

          {backendInfo && (
            <pre className="pre">
              {JSON.stringify(backendInfo, null, 2)}
            </pre>
          )}
        </section>
      </div>

      <section className="card">
        <h2>
          Cross-EC2 Message Board (GET / POST / DELETE)
          <button
            type="button"
            className="btn secondary"
            onClick={loadMessages}
            disabled={loadingMsgs}
          >
            Refresh
          </button>
        </h2>

        <form onSubmit={handleSendMessage} className="row">
          <input
            className="input"
            style={{ maxWidth: "180px" }}
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Your name"
          />
          <input
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Send a test message to Backend EC2..."
          />
          <button type="submit" className="btn">
            Send POST
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={handleClearMessages}
          >
            Clear
          </button>
        </form>

        {msgError && (
          <p style={{ color: "#fca5a5", marginTop: "0.75rem" }}>
            Message error: {msgError}
          </p>
        )}

        <ul className="msg-list">
          {messages.map((m) => (
            <li key={m.id} className="msg-item">
              <div className="msg-meta">
                <span>
                  <strong>{m.author}</strong> • handled by{" "}
                  <code>{m.handledByHost}</code>
                </span>
                <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
              </div>
              <div>{m.text}</div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
