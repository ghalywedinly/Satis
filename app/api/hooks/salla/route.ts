import { after, NextResponse, type NextRequest } from "next/server";
import { reportError } from "@/lib/observability/errors";
import { sallaWebhookSecret } from "@/lib/salla/client";
import { readSallaEvent, validSallaSignature } from "@/lib/salla/webhook";
import { forgetStore } from "@/modules/salla/connections";
import { queueDeliveredOrder, sendDueSallaOrders } from "@/modules/salla/jobs";

/**
 * Salla app webhook (see docs/runbooks/salla.md). Signed with the app's webhook secret
 * (X-Salla-Signature); anything unsigned is rejected. Delivered and completed orders of connected
 * stores join the waiting list; uninstalling the app on Salla disconnects the store.
 */
export async function POST(request: NextRequest) {
  const secret = sallaWebhookSecret();
  if (!secret) return new NextResponse(null, { status: 503 });
  const raw = await request.text();
  if (!validSallaSignature(raw, request.headers.get("x-salla-signature"), secret)) return new NextResponse(null, { status: 401 });

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const event = readSallaEvent(payload);
  try {
    if (event?.kind === "uninstalled") await forgetStore(event.merchantId);
    if (event?.kind === "order_done" && (await queueDeliveredOrder(event)) === "queued") {
      // Orders set to go out the same day don't wait for the daily job.
      after(async () => {
        try {
          await sendDueSallaOrders({ limit: 10, budgetMs: 20_000 });
        } catch (error) {
          reportError(error, { area: "salla_send" });
        }
      });
    }
  } catch (error) {
    reportError(error, { area: "salla_webhook" });
    // Salla retries failed deliveries; queueing the same order twice is harmless.
    return new NextResponse(null, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
