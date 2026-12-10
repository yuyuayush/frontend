import os from "os";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "ec2-learn-frontend",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    hostname: os.hostname(),
    nodeVersion: process.version,
    backendInternalUrlConfigured: Boolean(process.env.BACKEND_INTERNAL_URL),
    nextPublicApiUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000",
  });
}
