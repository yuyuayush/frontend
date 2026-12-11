"use client";

import { useEffect } from "react";
import ConnectionModeCard from "../components/ConnectionModeCard";
import HealthCards from "../components/HealthCards";
import MessageBoard from "../components/MessageBoard";
import SentryErrorLab from "../components/SentryErrorLab";
import ToastContainer from "../components/ToastContainer";
import TopBar from "../components/TopBar";
import WorkspaceTabs from "../components/WorkspaceTabs";
import { useLabStore } from "../store/useLabStore";

export default function HomePage() {
  const activeTab = useLabStore((s) => s.activeTab);
  const autoRefresh = useLabStore((s) => s.autoRefresh);
  const setAutoRefresh = useLabStore((s) => s.setAutoRefresh);
  const mode = useLabStore((s) => s.mode);
  const checkFrontendHealth = useLabStore((s) => s.checkFrontendHealth);
  const checkBackendHealth = useLabStore((s) => s.checkBackendHealth);
  const loadMessages = useLabStore((s) => s.loadMessages);

  useEffect(() => {
    checkFrontendHealth();
    checkBackendHealth(false, false);
    loadMessages(false);
  }, [mode, checkFrontendHealth, checkBackendHealth, loadMessages]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      checkFrontendHealth();
      checkBackendHealth(false, false);
    }, 5000);
    return () => clearInterval(timer);
  }, [autoRefresh, checkFrontendHealth, checkBackendHealth]);

  const showOverview = activeTab === "overview" || activeTab === "all";
  const showMessages = activeTab === "messages" || activeTab === "all";
  const showSentry = activeTab === "sentry" || activeTab === "all";

  return (
    <>
      <TopBar />

      <main className="container">
        <div className="card-header" style={{ marginBottom: "1rem" }}>
          <div className="section-header" style={{ marginBottom: 0 }}>
            <h1>Multi-EC2 Network &amp; Health Dashboard</h1>
            <p>
              Verify public vs. VPC private-IP routing, monitor live EC2 health,
              and test Sentry error capture.
            </p>
          </div>

          <label className="switch-label">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              style={{ display: "none" }}
            />
            <span className={`switch ${autoRefresh ? "on" : ""}`} />
            <span>Auto-Refresh (5s)</span>
          </label>
        </div>

        <WorkspaceTabs />

        {(showOverview || showMessages) && <ConnectionModeCard />}
        {showOverview && <HealthCards />}
        {showMessages && <MessageBoard />}
        {showSentry && <SentryErrorLab />}
      </main>

      <ToastContainer />
    </>
  );
}
