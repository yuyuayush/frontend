"use client";

import { useLabStore } from "../store/useLabStore";

export default function WorkspaceTabs() {
  const activeTab = useLabStore((s) => s.activeTab);
  const setActiveTab = useLabStore((s) => s.setActiveTab);
  const backendHealth = useLabStore((s) => s.backendHealth);
  const healthError = useLabStore((s) => s.healthError);
  const messagesCount = useLabStore((s) => s.messages.length);
  const sentryCount = useLabStore((s) => s.sentryEvents.length);

  const backendOk = !healthError && backendHealth?.status === "ok";

  return (
    <div className="workspace-tabs" role="tablist">
      <button
        type="button"
        className={`wtab ${activeTab === "overview" ? "active" : ""}`}
        onClick={() => setActiveTab("overview")}
      >
        Overview &amp; Health
        <span className="wtab-count">{backendOk ? "OK" : "ERR"}</span>
      </button>
      <button
        type="button"
        className={`wtab ${activeTab === "messages" ? "active" : ""}`}
        onClick={() => setActiveTab("messages")}
      >
        API Message Lab
        <span className="wtab-count">{messagesCount}</span>
      </button>
      <button
        type="button"
        className={`wtab ${activeTab === "sentry" ? "active" : ""}`}
        onClick={() => setActiveTab("sentry")}
      >
        Sentry Error Lab
        <span className="wtab-count">{sentryCount}</span>
      </button>
      <button
        type="button"
        className={`wtab ${activeTab === "all" ? "active" : ""}`}
        onClick={() => setActiveTab("all")}
      >
        All Panels
      </button>
    </div>
  );
}
