import { NextResponse, type NextRequest } from "next/server";
import { API_URL, SESSION_COOKIE } from "@/lib/constants";

const WEEK = 60 * 60 * 24 * 7;

/**
 * POST /api/auth/login | /api/auth/register | /api/auth/logout
 * Exchanges credentials with the API and keeps the JWT in an httpOnly cookie, so page scripts never see it.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;

  if (action === "logout") {
    const response = NextResponse.json({ ok: true });
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }
  if (action !== "login" && action !== "register") return NextResponse.json({ message: "Tidak ditemukan" }, { status: 404 });

  let upstream: Response;
  try {
    upstream = await fetch(`${API_URL}/auth/${action}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": request.headers.get("x-forwarded-for") ?? "" },
      body: await request.text(),
    });
  } catch {
    return NextResponse.json({ message: "Server API belum berjalan. Jalankan `npm run dev:api`." }, { status: 503 });
  }
  const body = (await upstream.json().catch(() => ({}))) as { accessToken?: string; user?: unknown; message?: unknown };
  if (!upstream.ok || !body.accessToken) return NextResponse.json({ message: body.message ?? "Gagal masuk" }, { status: upstream.status || 500 });

  const response = NextResponse.json({ user: body.user });
  response.cookies.set(SESSION_COOKIE, body.accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: WEEK,
  });
  return response;
}
