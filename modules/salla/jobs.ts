import "server-only";
import type { Locale } from "@/lib/i18n/routing";
import { reportError } from "@/lib/observability/errors";
import { consumeRateLimit } from "@/lib/rate-limit";
import { getSallaApi, isFakeSalla, sallaAccessToken } from "@/lib/salla/client";
import { sendTimeFor, withinSendingHours } from "@/lib/salla/schedule";
import type { SallaEvent, SallaProduct } from "@/lib/salla/webhook";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendRatingRequest } from "@/modules/whatsapp/send";

const MAX_ATTEMPTS = 3;

/** A delivered order from a connected store with automatic sending on: put it in the waiting list. */
export async function queueDeliveredOrder(event: Extract<SallaEvent, { kind: "order_done" }>, now = new Date()): Promise<"queued" | "ignored"> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) throw new Error("Salla orders need SUPABASE_SECRET_KEY");
  const { data: connection } = await supabase
    .from("salla_connections")
    .select("organization_id, delay_days, auto_send")
    .eq("merchant_id", event.merchantId)
    .maybeSingle();
  if (!connection) return "ignored";
  await supabase.from("salla_connections").update({ last_event_at: now.toISOString() }).eq("merchant_id", event.merchantId);
  if (!connection.auto_send) return "ignored";
  // The customer's number isn't kept: it's read from Salla again when the message goes out.
  const { error } = await supabase.from("salla_orders").upsert(
    {
      organization_id: connection.organization_id,
      salla_order_id: event.orderId,
      reference: event.reference,
      // The pretend store (tests) ignores sending hours here too, so tests pass at any time of day.
      send_after: (isFakeSalla() ? new Date(now.getTime() + connection.delay_days * 86_400_000) : sendTimeFor(now, connection.delay_days)).toISOString(),
    },
    { onConflict: "organization_id,salla_order_id", ignoreDuplicates: true },
  );
  if (error) throw error;
  return "queued";
}

/**
 * Keeps the order's products with the rating request, so the thank-you screen can ask about each
 * one. A failure here never undoes the message that already went out.
 */
async function saveOrderProducts(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  organizationId: string,
  requestId: string,
  products: SallaProduct[],
) {
  if (products.length === 0) return;
  const { error } = await supabase.from("order_products").insert(
    products.map((p, position) => ({ organization_id: organizationId, request_id: requestId, product_ref: p.product, name: p.name, image_url: p.image, position })),
  );
  if (error) reportError(error, { area: "salla_products" });
}

type Outcome = { sent: number; skipped: number; failed: number; waiting: number };

/** Sends the rating requests that are due. Runs from the daily job and after each Salla event. */
export async function sendDueSallaOrders({ limit = 50, now = new Date(), budgetMs = 45_000 }: { limit?: number; now?: Date; budgetMs?: number } = {}): Promise<Outcome> {
  const started = Date.now();
  const outcome: Outcome = { sent: 0, skipped: 0, failed: 0, waiting: 0 };
  const api = getSallaApi();
  const supabase = createSupabaseAdminClient();
  if (!api || !supabase || (!withinSendingHours(now) && !isFakeSalla())) return outcome;

  const { data: due, error } = await supabase
    .from("salla_orders")
    .select("id, organization_id, salla_order_id, reference, attempts")
    .eq("status", "waiting")
    .lte("send_after", now.toISOString())
    .order("send_after")
    .limit(limit);
  if (error) throw error;

  for (const item of due ?? []) {
    // Stay inside the server's time limit; what's left goes out on the next run.
    if (Date.now() - started > budgetMs) break;
    const finish = async (status: "sent" | "skipped" | "failed", extra: { skip_reason?: string; request_id?: string } = {}) => {
      await supabase.from("salla_orders").update({ status, attempts: item.attempts + 1, ...extra }).eq("id", item.id);
      outcome[status === "sent" ? "sent" : status === "skipped" ? "skipped" : "failed"]++;
    };
    // Try again in an hour, up to a few times, when something on the way was down.
    const retry = async (reason: string) => {
      if (item.attempts + 1 >= MAX_ATTEMPTS) return finish("failed", { skip_reason: reason });
      await supabase
        .from("salla_orders")
        .update({ attempts: item.attempts + 1, skip_reason: reason, send_after: new Date(now.getTime() + 3600_000).toISOString() })
        .eq("id", item.id);
      outcome.waiting++;
    };

    // Reserve the order for 15 minutes, so two runs at once never both handle it.
    const { data: reserved } = await supabase
      .from("salla_orders")
      .update({ send_after: new Date(now.getTime() + 15 * 60_000).toISOString() })
      .eq("id", item.id)
      .eq("status", "waiting")
      .lte("send_after", now.toISOString())
      .select("id");
    if (!reserved?.length) continue;

    try {
      const [{ data: connection }, { data: organization }] = await Promise.all([
        supabase.from("salla_connections").select("merchant_id, link_id, locale, auto_send").eq("organization_id", item.organization_id).maybeSingle(),
        supabase.from("organizations").select("id, name").eq("id", item.organization_id).single(),
      ]);
      if (!connection || !connection.auto_send || !connection.link_id || !organization) {
        await finish("skipped", { skip_reason: "off" });
        continue;
      }
      const token = await sallaAccessToken(api, connection.merchant_id);
      if (!token) {
        await finish("failed", { skip_reason: "no_access" });
        continue;
      }
      const order = await api.order(token, item.salla_order_id);
      if (!order) {
        await finish("skipped", { skip_reason: "not_found" });
        continue;
      }
      // Cancelled or returned since it was delivered: don't ask.
      if (order.status && order.status !== "delivered" && order.status !== "completed") {
        await finish("skipped", { skip_reason: "status" });
        continue;
      }
      if (!order.phone) {
        await finish("skipped", { skip_reason: "no_phone" });
        continue;
      }
      if (!(await consumeRateLimit("whatsappSend", organization.id))) {
        await retry("limit");
        continue;
      }
      const result = await sendRatingRequest({
        supabase,
        organization,
        linkId: connection.link_id,
        phone: order.phone,
        locale: connection.locale as Locale,
        orderRef: order.reference ?? item.reference,
        source: "salla",
      });
      if (!("error" in result)) {
        await finish("sent", { request_id: result.requestId || undefined });
        if (result.requestId) await saveOrderProducts(supabase, item.organization_id, result.requestId, order.products);
      }
      else if (result.error === "send_failed") await finish("failed", { skip_reason: "send_failed", request_id: result.requestId });
      else if (result.error === "not_configured") await retry("not_configured");
      else await finish("skipped", { skip_reason: result.error });
    } catch (e) {
      reportError(e, { area: "salla_send" });
      await retry("error");
    }
  }
  return outcome;
}
