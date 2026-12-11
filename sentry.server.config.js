import * as Sentry from "@sentry/nextjs";
import {
  getSamplingConfig,
  IGNORED_ERRORS,
  sanitizeSentryEvent,
  sanitizeSentryLog,
} from "./src/lib/sentryShared";

const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN || "";
const sampling = getSamplingConfig();

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  environment: sampling.environment,
  release: sampling.release,
  tracesSampleRate: sampling.tracesSampleRate,
  enableLogs: true,
  ignoreErrors: IGNORED_ERRORS,
  beforeSend: sanitizeSentryEvent,
  beforeSendLog: sanitizeSentryLog,
  integrations: [
    Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] }),
  ],
});
