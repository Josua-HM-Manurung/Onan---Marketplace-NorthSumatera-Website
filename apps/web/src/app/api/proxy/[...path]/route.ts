import type { NextRequest } from "next/server";
import { API_URL, SESSION_COOKIE } from "@/lib/constants";

/**
 * Backend-for-frontend proxy: /api/proxy/<path> → API_URL/<path> with the session token attached.
 * Bodies and responses are streamed through untouched, so uploads, file downloads and
 * Server-Sent Events (live progress, streaming chat answers) all work.
 */
async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  if (path.some((segment) => segment === ".." || segment.includes("/"))) return new Response("Bad path", { status: 400 });
  const target = `${API_URL}/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;

  const headers = new Headers();
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) headers.set("authorization", `Bearer ${token}`);
  for (const name of ["content-type", "accept", "x-forwarded-for"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const hasBody = !["GET", "HEAD"].includes(request.method);
  let upstream: Response;
  try {
    // Node's fetch needs duplex: "half" to stream a request body.
    const init: RequestInit & { duplex?: "half" } = {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      duplex: hasBody ? "half" : undefined,
      signal: request.signal,
      cache: "no-store",
    };
    upstream = await fetch(target, init);
  } catch {
    return Response.json({ message: "Server API tidak dapat dihubungi." }, { status: 503 });
  }

  const responseHeaders = new Headers();
  for (const name of ["content-type", "content-disposition", "cache-control"]) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  if (upstream.headers.get("content-type")?.includes("text/event-stream")) {
    responseHeaders.set("cache-control", "no-cache, no-transform");
    responseHeaders.set("x-accel-buffering", "no");
  }
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const PUT = forward;
export const DELETE = forward;
export const dynamic = "force-dynamic";
