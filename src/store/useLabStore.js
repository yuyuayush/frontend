import { create } from "zustand";
import apiClient, { buildApiUrl } from "../lib/apiClient";
import { log } from "../lib/monitoring";

const DEFAULT_PUBLIC_API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export const useLabStore = create((set, get) => ({
  // Navigation & polling
  activeTab: "overview", // "overview" | "messages" | "sentry" | "all"
  autoRefresh: false,

  // Routing mode
  mode: "direct", // "direct" | "proxy"
  directUrl: DEFAULT_PUBLIC_API,

  // Health state
  frontendHealth: null,
  backendHealth: null,
  backendInfo: null,
  latencyMs: null,
  healthError: null,
  loadingHealth: false,

  // Message board state
  messages: [],
  loadingMsgs: false,
  msgError: null,

  // Sentry Error Lab event log
  sentryEvents: [],

  // Toast notifications
  toasts: [],

  setActiveTab: (activeTab) => set({ activeTab }),
  setAutoRefresh: (autoRefresh) => {
    set({ autoRefresh });
    get().notify(
      autoRefresh ? "Auto-refresh enabled (every 5s)" : "Auto-refresh paused",
      "info"
    );
  },
  setMode: (mode) => {
    set({ mode });
    log.info(log.fmt`Switched EC2 routing mode to ${mode}`, { mode });
  },
  setDirectUrl: (directUrl) => set({ directUrl }),

  notify: (message, type = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, message, type }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 3500);
  },

  pushSentryEvent: (entry) => {
    set((state) => ({
      sentryEvents: [
        { ...entry, time: new Date().toLocaleTimeString() },
        ...state.sentryEvents.slice(0, 7),
      ],
    }));
    get().notify(
      `${entry.scenario} triggered${
        entry.eventId ? ` (ID: ${String(entry.eventId).slice(0, 8)}…)` : ""
      }`,
      "info"
    );
  },

  clearSentryEvents: () => set({ sentryEvents: [] }),

  checkFrontendHealth: async () => {
    try {
      const { data } = await apiClient.get("/api/health", { skipSentry: true });
      set({ frontendHealth: data });
    } catch (err) {
      set({
        frontendHealth: {
          status: "error",
          error: err instanceof Error ? err.message : String(err),
        },
      });
    }
  },

  checkBackendHealth: async (includeInfo = false, announce = false) => {
    const { mode, directUrl, notify } = get();
    set({ loadingHealth: true, healthError: null });
    const start = performance.now();

    try {
      const target = buildApiUrl(
        mode,
        directUrl,
        includeInfo ? "api/info" : "health"
      );
      const { data } = await apiClient.get(target, {
        skipSentry: !announce,
      });
      const elapsed = Math.round(performance.now() - start);
      set({ latencyMs: elapsed });

      if (includeInfo) {
        set({ backendInfo: data });
        if (announce) notify(`Fetched /api/info in ${elapsed}ms`, "ok");
      } else {
        set({ backendHealth: data });
        if (announce) notify(`Backend /health OK (${elapsed}ms)`, "ok");
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to connect to backend";
      set({ latencyMs: null, healthError: msg });
      if (announce) {
        log.warn("Backend EC2 health check failed", { mode, error: msg });
        notify(`Backend unreachable: ${msg}`, "err");
      }
    } finally {
      set({ loadingHealth: false });
    }
  },

  loadMessages: async (announce = false) => {
    const { mode, directUrl, notify } = get();
    set({ loadingMsgs: true, msgError: null });
    try {
      const target = buildApiUrl(mode, directUrl, "api/messages");
      const { data } = await apiClient.get(target, {
        skipSentry: !announce,
      });
      set({ messages: data.messages || [] });
      if (announce) {
        notify(`Loaded ${(data.messages || []).length} messages`, "ok");
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load messages";
      set({ msgError: msg });
      if (announce) notify(msg, "err");
    } finally {
      set({ loadingMsgs: false });
    }
  },

  sendMessage: async (author, text) => {
    const { mode, directUrl, notify, loadMessages } = get();
    set({ msgError: null });
    try {
      const target = buildApiUrl(mode, directUrl, "api/messages");
      await apiClient.post(target, { author, text });
      log.info("Posted message to backend EC2", {
        mode,
        author,
        textLength: text.trim().length,
      });
      notify("Message sent via POST /api/messages", "ok");
      await loadMessages(false);
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to send message";
      set({ msgError: msg });
      notify(msg, "err");
      return false;
    }
  },

  clearMessages: async () => {
    const { mode, directUrl, notify, loadMessages } = get();
    set({ msgError: null });
    try {
      const target = buildApiUrl(mode, directUrl, "api/messages");
      await apiClient.delete(target);
      notify("Cleared messages on backend", "info");
      await loadMessages(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to clear";
      set({ msgError: msg });
      notify(msg, "err");
    }
  },
}));
