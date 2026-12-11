"use client";

import { useState } from "react";
import { useLabStore } from "../store/useLabStore";

export default function MessageBoard() {
  const [author, setAuthor] = useState("EC2 Learner");
  const [text, setText] = useState("");

  const messages = useLabStore((s) => s.messages);
  const loadingMsgs = useLabStore((s) => s.loadingMsgs);
  const msgError = useLabStore((s) => s.msgError);
  const loadMessages = useLabStore((s) => s.loadMessages);
  const sendMessage = useLabStore((s) => s.sendMessage);
  const clearMessages = useLabStore((s) => s.clearMessages);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    const ok = await sendMessage(author, text);
    if (ok) setText("");
  }

  return (
    <section className="card">
      <div className="card-header">
        <h2 className="card-title">
          Cross-EC2 Message Board (GET / POST / DELETE)
        </h2>
        <button
          type="button"
          className="btn secondary sm"
          onClick={() => loadMessages(true)}
          disabled={loadingMsgs}
        >
          {loadingMsgs ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="row">
        <input
          className="input"
          style={{ maxWidth: "190px" }}
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="Sender name"
        />
        <input
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Send a test payload to your Backend EC2..."
        />
        <button type="submit" className="btn">
          Send POST
        </button>
        <button
          type="button"
          className="btn danger"
          onClick={clearMessages}
        >
          Clear
        </button>
      </form>

      {msgError && (
        <div className="alert-error">
          <strong>Message request failed:</strong> {msgError}
        </div>
      )}

      {messages.length === 0 ? (
        <p className="muted" style={{ marginTop: "1rem", marginBottom: 0 }}>
          No messages yet. Send a POST request above to verify end-to-end
          connectivity.
        </p>
      ) : (
        <ul className="msg-list">
          {messages.map((m) => (
            <li key={m.id} className="msg-item">
              <div className="msg-meta">
                <span>
                  <span className="avatar">
                    {(m.author || "A").charAt(0).toUpperCase()}
                  </span>
                  <strong style={{ color: "var(--text)" }}>{m.author}</strong> ·
                  handled by <code>{m.handledByHost}</code>
                </span>
                <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
              </div>
              <div style={{ fontSize: "0.92rem" }}>{m.text}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
