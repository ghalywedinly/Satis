import { createHmac, timingSafeEqual } from "node:crypto";
import { normalizePhone } from "@/lib/whatsapp/phone";

/** Salla signs each webhook: X-Salla-Signature = hex HMAC-SHA256 of the raw body with the webhook secret. */
export function validSallaSignature(rawBody: string, header: string | null, secret: string): boolean {
  if (!header || !/^[a-f0-9]{64}$/i.test(header)) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest();
  return timingSafeEqual(Buffer.from(header, "hex"), expected);
}

/** Order statuses after which the customer has their order: time to ask how it went. */
const DONE = new Set(["delivered", "completed"]);

export type SallaEvent =
  | { kind: "order_done"; merchantId: number; orderId: number; reference: string | null; phone: string | null }
  | { kind: "uninstalled"; merchantId: number }
  | { kind: "other"; merchantId: number | null };

type Customer = { mobile?: string | number; mobile_code?: string | number } | null | undefined;
type OrderLike = { id?: number | string; reference_id?: number | string; status?: { slug?: string } | string; customer?: Customer };

/** The customer's mobile in international digits, from Salla's mobile_code + mobile. */
export function sallaPhone(customer: Customer): string | null {
  if (!customer?.mobile) return null;
  const code = String(customer.mobile_code ?? "").replace(/\D/g, "");
  const mobile = String(customer.mobile).replace(/\D/g, "");
  return normalizePhone(code ? `+${code}${mobile.replace(/^0+/, "")}` : mobile);
}

/** The slug of an order's status, from the order or from the event itself. */
const slugOf = (status: OrderLike["status"]) => (typeof status === "string" ? status : status?.slug);

/**
 * What Satis needs from a Salla webhook call. Order events carry the order either as `data` or as
 * `data.order` (status updates); the status slug may sit on the order or on `data.status`.
 */
export function readSallaEvent(payload: unknown): SallaEvent | null {
  const body = payload as { event?: string; merchant?: number | string; data?: OrderLike & { order?: OrderLike; status?: unknown } } | null;
  if (!body?.event) return null;
  const merchantId = Number(body.merchant);
  if (!Number.isSafeInteger(merchantId) || merchantId <= 0) return null;
  if (body.event === "app.uninstalled") return { kind: "uninstalled", merchantId };
  if (body.event !== "order.status.updated" && body.event !== "order.updated") return { kind: "other", merchantId };

  const data = body.data ?? {};
  const order: OrderLike = data.order ?? data;
  const slug = slugOf(order.status) ?? slugOf(data.status as OrderLike["status"]);
  const orderId = Number(order.id);
  if (!slug || !DONE.has(slug) || !Number.isSafeInteger(orderId) || orderId <= 0) return { kind: "other", merchantId };
  const reference = order.reference_id != null ? String(order.reference_id).slice(0, 60) : null;
  return { kind: "order_done", merchantId, orderId, reference, phone: sallaPhone(order.customer ?? data.customer) };
}

export type SallaProduct = { product: string; name: string; image: string | null };

type ItemLike = {
  name?: unknown;
  product_id?: unknown;
  product?: { id?: unknown; name?: unknown; thumbnail?: unknown; image?: { url?: unknown } | unknown } | null;
  thumbnail?: unknown;
  images?: { image?: unknown; url?: unknown }[] | null;
};

const httpsUrl = (value: unknown): string | null => {
  if (typeof value !== "string" || value.length > 500) return null;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
};

/**
 * The products in a Salla order (its `items`): Salla's product id, name and a picture. The same
 * product bought twice is listed once; items without a product id (gift wrap, fees) are skipped.
 * At most 20, in the order's own order.
 */
export function sallaOrderProducts(items: unknown): SallaProduct[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: SallaProduct[] = [];
  for (const raw of items as ItemLike[]) {
    if (!raw || typeof raw !== "object") continue;
    const id = String(raw.product_id ?? raw.product?.id ?? "");
    const name = String(raw.name ?? raw.product?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
    if (!/^[0-9]{1,20}$/.test(id) || !name || seen.has(id)) continue;
    seen.add(id);
    const productImage = raw.product?.image;
    const image =
      httpsUrl(raw.product?.thumbnail) ??
      httpsUrl(raw.thumbnail) ??
      httpsUrl(productImage && typeof productImage === "object" ? (productImage as { url?: unknown }).url : productImage) ??
      httpsUrl(raw.images?.[0]?.image) ??
      httpsUrl(raw.images?.[0]?.url);
    out.push({ product: id, name, image });
    if (out.length === 20) break;
  }
  return out;
}
