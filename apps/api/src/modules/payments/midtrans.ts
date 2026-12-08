import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Minimal Midtrans Snap client over fetch (no SDK).
 *  - Snap:   POST {app}/snap/v1/transactions  → { token, redirect_url }
 *  - Status: GET  {api}/v2/{order_id}/status
 *  - Notifications are verified with SHA512(order_id + status_code + gross_amount + server_key).
 */
export type MidtransConfig = { serverKey: string; production: boolean };

export type MidtransNotification = {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key?: string;
  transaction_status: string;
  fraud_status?: string;
  payment_type?: string;
  transaction_id?: string;
  [key: string]: unknown;
};

export class MidtransError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

const hosts = (production: boolean) =>
  production
    ? { app: "https://app.midtrans.com", api: "https://api.midtrans.com" }
    : { app: "https://app.sandbox.midtrans.com", api: "https://api.sandbox.midtrans.com" };

const authHeader = (serverKey: string) => `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;

export async function createSnapTransaction(
  config: MidtransConfig,
  input: {
    orderId: string;
    grossAmount: number;
    customer: { name: string; email: string; phone?: string | null };
    finishUrl: string;
    expiryMinutes: number;
  },
): Promise<{ token: string; redirect_url: string }> {
  const response = await fetch(`${hosts(config.production).app}/snap/v1/transactions`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: authHeader(config.serverKey) },
    body: JSON.stringify({
      transaction_details: { order_id: input.orderId, gross_amount: input.grossAmount },
      customer_details: { first_name: input.customer.name.slice(0, 50), email: input.customer.email, phone: input.customer.phone ?? undefined },
      callbacks: { finish: input.finishUrl },
      expiry: { unit: "minutes", duration: input.expiryMinutes },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  const body = (await response.json().catch(() => ({}))) as { token?: string; redirect_url?: string; error_messages?: string[] };
  if (!response.ok || !body.token || !body.redirect_url) {
    throw new MidtransError(`Midtrans menolak transaksi: ${(body.error_messages ?? [response.statusText]).join("; ")}`, response.status);
  }
  return { token: body.token, redirect_url: body.redirect_url };
}

/** Returns null when Midtrans has no transaction yet (the buyer never opened the payment page). */
export async function getTransactionStatus(config: MidtransConfig, orderId: string): Promise<MidtransNotification | null> {
  const response = await fetch(`${hosts(config.production).api}/v2/${encodeURIComponent(orderId)}/status`, {
    headers: { Accept: "application/json", Authorization: authHeader(config.serverKey) },
    signal: AbortSignal.timeout(15_000),
  });
  const body = (await response.json().catch(() => ({}))) as MidtransNotification & { status_code?: string };
  if (body.status_code === "404") return null;
  if (!response.ok) throw new MidtransError(`Gagal memeriksa status Midtrans (${response.status})`, response.status);
  return body;
}

export function signatureFor(notification: Pick<MidtransNotification, "order_id" | "status_code" | "gross_amount">, serverKey: string) {
  return createHash("sha512").update(`${notification.order_id}${notification.status_code}${notification.gross_amount}${serverKey}`).digest("hex");
}

export function verifySignature(notification: MidtransNotification, serverKey: string): boolean {
  if (!notification.signature_key) return false;
  const expected = Buffer.from(signatureFor(notification, serverKey));
  const given = Buffer.from(String(notification.signature_key));
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export type PaymentOutcome = "PAID" | "PENDING" | "FAILED" | "EXPIRED" | "CANCELLED";

/** Midtrans transaction_status → our payment status (see Midtrans "Transaction Status" docs). */
export function outcomeOf(transactionStatus: string, fraudStatus?: string): PaymentOutcome {
  switch (transactionStatus) {
    case "settlement":
      return "PAID";
    case "capture":
      return fraudStatus === "challenge" ? "PENDING" : fraudStatus === "deny" ? "FAILED" : "PAID";
    case "pending":
    case "authorize":
      return "PENDING";
    case "expire":
      return "EXPIRED";
    case "cancel":
      return "CANCELLED";
    default:
      return "FAILED"; // deny, failure, refund, etc.
  }
}
