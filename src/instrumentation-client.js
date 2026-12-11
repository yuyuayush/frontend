import * as Sentry from "@sentry/nextjs";
import {
  getSamplingConfig,
  IGNORED_ERRORS,
  sanitizeSentryEvent,
  sanitizeSentryLog,
} from "./lib/sentryShared";

const sampling = getSamplingConfig();

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN || "",
  enabled: Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN),
  environment: sampling.environment,
  release: sampling.release,
  tracesSampleRate: sampling.tracesSampleRate,
  replaysSessionSampleRate: sampling.replaysSessionSampleRate,
  replaysOnErrorSampleRate: sampling.replaysOnErrorSampleRate,
  enableLogs: true,
  ignoreErrors: IGNORED_ERRORS,
  beforeSend: sanitizeSentryEvent,
  beforeSendLog: sanitizeSentryLog,
  integrations: [
    Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] }),
    Sentry.replayIntegration({
      maskAllText: false,
      blockAllMedia: false,
    }),
  ],
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
