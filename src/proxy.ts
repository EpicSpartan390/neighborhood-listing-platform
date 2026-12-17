import { NextRequest, NextResponse } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

function requestIdentity(request: NextRequest) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

function rateLimit(request: NextRequest) {
  const strict = !["GET", "HEAD", "OPTIONS"].includes(request.method);
  const windowMs = strict ? 60 * 60 * 1000 : 15 * 60 * 1000;
  const maximum = strict ? 5 : 100;
  const now = Date.now();
  const key = `${requestIdentity(request)}:${strict ? "write" : "read"}`;
  const current = buckets.get(key);
  const bucket = !current || current.resetAt <= now
    ? { count: 0, resetAt: now + windowMs }
    : current;

  bucket.count += 1;
  buckets.set(key, bucket);
  return { allowed: bucket.count <= maximum, maximum, remaining: Math.max(0, maximum - bucket.count), resetAt: bucket.resetAt };
}

export function proxy(request: NextRequest) {
  const origin = request.headers.get("origin");
  const sameOrigin = !origin || origin === request.nextUrl.origin;
  const unsafeMethod = !["GET", "HEAD", "OPTIONS"].includes(request.method);

  if (unsafeMethod && !sameOrigin) {
    return NextResponse.json(
      { error: { code: "ORIGIN_NOT_ALLOWED", message: "Cross-origin request blocked." } },
      { status: 403 },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 10 * 1024) {
    return NextResponse.json(
      { error: { code: "PAYLOAD_TOO_LARGE", message: "Request body exceeds 10 KiB." } },
      { status: 413 },
    );
  }

  const limit = rateLimit(request);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many requests. Try again later." } },
      { status: 429, headers: { "Retry-After": String(Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))) } },
    );
  }

  const response = NextResponse.next();
  response.headers.set("X-RateLimit-Limit", String(limit.maximum));
  response.headers.set("X-RateLimit-Remaining", String(limit.remaining));
  return response;
}

export const config = { matcher: "/api/:path*" };
