"use client";

/** Browser-side calls go through the Next.js proxy, which attaches the httpOnly session token. */
export class ClientError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function send<T>(path: string, init: { method?: string; body?: unknown; form?: FormData; signal?: AbortSignal } = {}): Promise<T> {
  const response = await fetch(`/api/proxy${path}`, {
    method: init.method ?? (init.body || init.form ? "POST" : "GET"),
    headers: init.body !== undefined ? { "content-type": "application/json" } : undefined,
    body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
    signal: init.signal,
  });
  if (response.status === 401) {
    window.location.href = `/masuk?lanjut=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    throw new ClientError("Sesi berakhir", 401);
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { message?: string | string[] };
    const message = Array.isArray(body.message) ? body.message[0] : body.message;
    throw new ClientError(message ?? "Terjadi kesalahan. Coba lagi.", response.status);
  }
  return response.json() as Promise<T>;
}
