import { createHmac, timingSafeEqual } from "node:crypto";

/** Meta signs each webhook call with the app secret: X-Hub-Signature-256: sha256=<hex HMAC of the body>. */
export function validSignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest();
  const given = Buffer.from(header.slice(7), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Replies that mean "stop messaging me", in English and Arabic. */
const STOP_WORDS = new Set(["stop", "unsubscribe", "إيقاف", "ايقاف", "الغاء", "إلغاء", "توقف", "قف"]);

export type StatusUpdate = { messageId: string; status: "delivered" | "read" | "failed"; failure: string | null };

type Payload = {
  entry?: {
    changes?: {
      value?: {
        statuses?: { id?: string; status?: string; errors?: { code?: number; title?: string }[] }[];
        messages?: { from?: string; type?: string; text?: { body?: string }; button?: { text?: string } }[];
      };
    }[];
  }[];
};

/**
 * What we need from a WhatsApp webhook call: delivery updates for messages we sent, and the
 * numbers of customers who replied STOP. Message text is read only for that and never kept.
 */
export function readWebhook(payload: unknown): { statuses: StatusUpdate[]; optOuts: string[] } {
  const statuses: StatusUpdate[] = [];
  const optOuts: string[] = [];
  for (const entry of (payload as Payload)?.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const s of change.value?.statuses ?? []) {
        if (!s.id || (s.status !== "delivered" && s.status !== "read" && s.status !== "failed")) continue;
        const error = s.errors?.[0];
        statuses.push({ messageId: s.id, status: s.status, failure: s.status === "failed" && error ? `${error.code ?? ""} ${error.title ?? ""}`.trim() : null });
      }
      for (const m of change.value?.messages ?? []) {
        const reply = (m.text?.body ?? m.button?.text ?? "").trim().toLowerCase();
        if (m.from && /^\d{8,15}$/.test(m.from) && STOP_WORDS.has(reply)) optOuts.push(m.from);
      }
    }
  }
  return { statuses, optOuts };
}
