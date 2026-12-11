const SENSITIVE_KEY_PATTERN = /(password|token|secret|authorization|cookie|api[-_]?key)/i;

/**
 * Recursively redacts sensitive keys from objects before sending events to Sentry.
 */
export function scrubSensitiveData(value, depth = 0) {
  if (depth > 4 || value == null || typeof value !== "object") {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => scrubSensitiveData(item, depth + 1));
  }

  const cleaned = {};
  for (const [key, val] of Object.entries(value)) {
    cleaned[key] = SENSITIVE_KEY_PATTERN.test(key)
      ? "[Filtered]"
      : scrubSensitiveData(val, depth + 1);
  }
  return cleaned;
}

/**
 * Shared beforeSend hook: strips sensitive headers/extras and drops noisy errors.
 */
export function sanitizeSentryEvent(event, hint) {
  const originalError = hint?.originalException;
  if (originalError?.name === "AbortError" || originalError?.code === "ERR_CANCELED") {
    return null;
  }

  if (event.request?.headers) {
    event.request.headers = scrubSensitiveData(event.request.headers);
  }
  if (event.extra) {
    event.extra = scrubSensitiveData(event.extra);
  }

  return event;
}

/**
 * Shared beforeSendLog hook: redacts sensitive attributes in structured Sentry logs.
 */
export function sanitizeSentryLog(log) {
  if (log?.attributes) {
    log.attributes = scrubSensitiveData(log.attributes);
  }
  return log;
}

export const IGNORED_ERRORS = [
  "ResizeObserver loop limit exceeded",
  "ResizeObserver loop completed with undelivered notifications",
  "Non-Error promise rejection captured",
  /^AbortError/,
];

export function getSamplingConfig() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    environment: process.env.NEXT_PUBLIC_APP_ENV || process.env.NODE_ENV || "development",
    release: process.env.NEXT_PUBLIC_APP_VERSION || "ec2-learn@1.0.0",
    tracesSampleRate: isProd ? 0.1 : 1.0,
    replaysSessionSampleRate: isProd ? 0.05 : 0.1,
    replaysOnErrorSampleRate: 1.0,
  };
}
