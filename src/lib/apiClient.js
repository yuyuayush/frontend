import axios from "axios";
import { captureError, trackBreadcrumb } from "./monitoring";

/**
 * Shared URL builder for Direct (Browser -> Backend EC2) vs Server Proxy (/api/proxy/*).
 */
export function buildApiUrl(mode, directUrl, path) {
  const cleanPath = String(path || "").replace(/^\/+/, "");
  if (mode === "proxy") {
    return `/api/proxy/${cleanPath}`;
  }
  return `${String(directUrl || "").replace(/\/+$/, "")}/${cleanPath}`;
}

function normalizePathForFingerprint(rawUrl = "") {
  try {
    const parsed = new URL(rawUrl, "http://localhost");
    return parsed.pathname.replace(/\/\d+/g, "/:id");
  } catch {
    return String(rawUrl).split("?")[0];
  }
}

/**
 * Centralized Axios client.
 * - Records HTTP breadcrumbs before every request
 * - Ignores aborted/cancelled requests (ERR_CANCELED)
 * - Captures 5xx, network failures, and unexpected 4xx with clean fingerprinting
 * - Supports `config.skipSentry = true` for background polling
 */
const apiClient = axios.create({
  timeout: 8000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  trackBreadcrumb({
    category: "http.axios",
    message: `${(config.method || "GET").toUpperCase()} ${config.url}`,
    level: "info",
  });
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error) || error.code === "ERR_CANCELED") {
      return Promise.reject(error);
    }

    const status = error.response?.status ?? "NETWORK_ERROR";
    const url = error.config?.url || "unknown";
    const method = (error.config?.method || "GET").toUpperCase();
    const serverMsg =
      error.response?.data?.error ||
      error.message ||
      `Request failed (${status})`;

    let eventId = null;
    const shouldReport = !error.config?.skipSentry;

    if (shouldReport) {
      eventId = captureError(error, {
        tags: {
          layer: "axios-interceptor",
          httpStatus: String(status),
          httpMethod: method,
        },
        extra: {
          url,
          status,
          responseData: error.response?.data ?? null,
        },
        fingerprint: [method, normalizePathForFingerprint(url), String(status)],
      });
    }

    const normalizedError = new Error(serverMsg);
    normalizedError.status = status;
    normalizedError.sentryEventId = eventId;
    normalizedError.cause = error;

    return Promise.reject(normalizedError);
  }
);

export default apiClient;
