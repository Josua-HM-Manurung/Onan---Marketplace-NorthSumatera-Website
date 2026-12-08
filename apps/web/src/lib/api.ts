import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { API_URL, SESSION_COOKIE } from "./constants";
import type { SessionUser } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function token() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/** Server-side GET to the API with the session token. 401 sends the user back to the login page. */
export async function api<T>(path: string, options: { next?: string } = {}): Promise<T> {
  const bearer = await token();
  const response = await fetch(`${API_URL}${path}`, {
    headers: bearer ? { authorization: `Bearer ${bearer}` } : {},
    cache: "no-store",
  }).catch(() => {
    throw new ApiError("API tidak dapat dihubungi. Pastikan `npm run dev:api` sedang berjalan.", 503);
  });
  if (response.status === 401) redirect(`/masuk?lanjut=${encodeURIComponent(options.next ?? "/")}`);
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { message?: string | string[] };
    const message = Array.isArray(body.message) ? body.message[0] : body.message;
    throw new ApiError(message ?? `Permintaan gagal (${response.status})`, response.status);
  }
  return response.json() as Promise<T>;
}

/** Like api(), but returns null for 404 so pages can call notFound(). */
export async function apiOrNull<T>(path: string, options: { next?: string } = {}): Promise<T | null> {
  try {
    return await api<T>(path, options);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}

/** The logged-in user, or null. Cached for the duration of one request. */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const bearer = await token();
  if (!bearer) return null;
  try {
    const response = await fetch(`${API_URL}/auth/me`, { headers: { authorization: `Bearer ${bearer}` }, cache: "no-store" });
    return response.ok ? ((await response.json()) as SessionUser) : null;
  } catch {
    return null;
  }
});

/** For pages behind login; `next` is where to return after logging in. */
export async function requireSession(next = "/"): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect(`/masuk?lanjut=${encodeURIComponent(next)}`);
  return user;
}
