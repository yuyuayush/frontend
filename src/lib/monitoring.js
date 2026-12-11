import * as Sentry from "@sentry/nextjs";

/**
 * Centralized observability facade.
 * Components import from here instead of calling @sentry/nextjs directly,
 * ensuring consistent tags, safe no-ops, and easy provider swapping.
 */

export function captureError(error, { tags = {}, extra = {}, fingerprint } = {}) {
  return Sentry.withScope((scope) => {
    for (const [k, v] of Object.entries(tags)) {
      scope.setTag(k, String(v));
    }
    if (Object.keys(extra).length > 0) {
      scope.setExtras(extra);
    }
    if (Array.isArray(fingerprint) && fingerprint.length > 0) {
      scope.setFingerprint(fingerprint);
    }
    return Sentry.captureException(error);
  });
}

export function captureWarning(message, { tags = {}, extra = {} } = {}) {
  return Sentry.withScope((scope) => {
    for (const [k, v] of Object.entries(tags)) {
      scope.setTag(k, String(v));
    }
    if (Object.keys(extra).length > 0) {
      scope.setExtras(extra);
    }
    return Sentry.captureMessage(message, "warning");
  });
}

export function trackBreadcrumb({ category = "app", message, level = "info", data } = {}) {
  Sentry.addBreadcrumb({
    category,
    message,
    level,
    data,
  });
}

export function setMonitoringUser(user) {
  Sentry.setUser(user);
}

export function clearMonitoringUser() {
  Sentry.setUser(null);
}

export function traceAsync(name, op, fn) {
  return Sentry.startSpan({ name, op }, fn);
}

/**
 * Structured Sentry logger facade.
 * Best practice: pass structured attributes as the 2nd argument (or use `log.fmt`)
 * so Sentry can index, filter, and group log patterns without string concatenation.
 */
export const log = {
  trace: (message, attributes) => Sentry.logger.trace(message, attributes),
  debug: (message, attributes) => Sentry.logger.debug(message, attributes),
  info: (message, attributes) => Sentry.logger.info(message, attributes),
  warn: (message, attributes) => Sentry.logger.warn(message, attributes),
  error: (message, attributes) => Sentry.logger.error(message, attributes),
  fatal: (message, attributes) => Sentry.logger.fatal(message, attributes),
  fmt: Sentry.logger.fmt,
};
