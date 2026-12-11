import * as Sentry from "@sentry/nextjs";
import { NextResponse } from "next/server";

/**
 * Wraps a Next.js App Router API handler with automatic Sentry error capture,
 * flush before response exit, and safe 500 JSON formatting.
 */
export function withSentryRoute(handler, { routeName = "api-route" } = {}) {
  return async function wrappedHandler(request, context) {
    try {
      return await handler(request, context);
    } catch (error) {
      const eventId = Sentry.withScope((scope) => {
        scope.setTag("layer", "nextjs-server");
        scope.setTag("route", routeName);
        scope.setExtra("method", request.method);
        scope.setExtra("url", request.nextUrl?.pathname || routeName);
        return Sentry.captureException(error);
      });

      await Sentry.flush(2000);

      const isProd = process.env.NODE_ENV === "production";
      return NextResponse.json(
        {
          error: isProd
            ? "Internal server error"
            : error instanceof Error
            ? error.message
            : "Internal server error",
          name: error?.name || "Error",
          sentryEventId: eventId,
          layer: "nextjs-server",
        },
        { status: 500 }
      );
    }
  };
}
