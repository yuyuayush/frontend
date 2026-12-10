import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function getBackendBaseUrl() {
  return (
    process.env.BACKEND_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5000"
  ).replace(/\/+$/, "");
}

async function forwardRequest(request, context) {
  const { path = [] } = await context.params;
  const targetPath = Array.isArray(path) ? path.join("/") : path;
  const search = request.nextUrl.search || "";
  const targetUrl = `${getBackendBaseUrl()}/${targetPath}${search}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const init = {
      method: request.method,
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    };

    if (request.method !== "GET" && request.method !== "HEAD") {
      const bodyText = await request.text();
      if (bodyText) {
        init.body = bodyText;
      }
    }

    const upstream = await fetch(targetUrl, init);
    const text = await upstream.text();

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }

    return NextResponse.json(
      {
        proxiedVia: "nextjs-server",
        targetUrl,
        ...data,
      },
      { status: upstream.status }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to reach backend from Next.js server",
        targetUrl,
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request, context) {
  return forwardRequest(request, context);
}

export async function POST(request, context) {
  return forwardRequest(request, context);
}

export async function DELETE(request, context) {
  return forwardRequest(request, context);
}
