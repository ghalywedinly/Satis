import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { serverEnv } from "@/lib/env/server";
import { reportError } from "@/lib/observability/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hashPhone } from "@/lib/whatsapp/provider";
import { readWebhook, validSignature } from "@/lib/whatsapp/webhook";

/**
 * WhatsApp Cloud API webhook (see docs/runbooks/whatsapp.md).
 * GET: Meta checks the URL with the verify token. POST: delivery updates and customer replies,
 * signed with the app secret; anything unsigned is rejected.
 */

const sameText = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const token = serverEnv.WHATSAPP_VERIFY_TOKEN;
  if (token && params.get("hub.mode") === "subscribe" && sameText(params.get("hub.verify_token") ?? "", token)) {
    return new NextResponse(params.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new NextResponse(null, { status: 403 });
}

export async function POST(request: NextRequest) {
  const secret = serverEnv.WHATSAPP_APP_SECRET;
  const supabase = createSupabaseAdminClient();
  if (!secret || !supabase) return new NextResponse(null, { status: 503 });

  const raw = await request.text();
  if (!validSignature(raw, request.headers.get("x-hub-signature-256"), secret)) return new NextResponse(null, { status: 401 });

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const { statuses, optOuts } = readWebhook(payload);
  try {
    for (const s of statuses) {
      const { error } = await supabase.rpc("update_whatsapp_status", { p_message_id: s.messageId, p_status: s.status, p_failure: s.failure ?? undefined });
      if (error) throw error;
    }
    for (const phone of optOuts) {
      const { error } = await supabase.rpc("whatsapp_opt_out", { p_phone_hash: hashPhone(phone) });
      if (error) throw error;
    }
  } catch (error) {
    reportError(error, { area: "whatsapp_webhook" });
    // Meta retries failed deliveries, and every update here is safe to apply twice.
    return new NextResponse(null, { status: 500 });
  }
  return new NextResponse(null, { status: 200 });
}
