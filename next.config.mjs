import { withSentryConfig } from "@sentry/nextjs/config";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

export default withSentryConfig(nextConfig, {
  org: "nope-5o",
  project: "javascript-nextjs-sentry-leaning",
  // Suppresses build-time source map upload logs when SENTRY_AUTH_TOKEN is not set
  silent: !process.env.CI,
  telemetry: false,
});
