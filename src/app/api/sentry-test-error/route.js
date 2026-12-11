import { withSentryRoute } from "../../../lib/withSentryRoute";

export const dynamic = "force-dynamic";

export const GET = withSentryRoute(
  async () => {
    const err = new Error(
      "Simulated Next.js Server-Side API Error (/api/sentry-test-error)"
    );
    err.name = "ServerRouteError";
    throw err;
  },
  { routeName: "/api/sentry-test-error" }
);
