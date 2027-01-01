"use server";

import { captureServerEvent } from "@/lib/observability/analytics";
import { reportError } from "@/lib/observability/errors";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { type ProductReviewsInput, productReviewsSchema } from "./schemas";

/**
 * Public: a customer rates the products of their order on the thank-you screen. The token from
 * their WhatsApp link proves the order is theirs (checked again by the database). Comments are
 * published only when they ticked the box.
 */
export async function submitProductReviews(input: ProductReviewsInput): Promise<{ ok: boolean }> {
  const parsed = productReviewsSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const data = parsed.data;
  if (!(await consumeRateLimit("surveySubmit", `${await clientIp()}:products`))) return { ok: false };

  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false };
  const { data: saved, error } = await supabase.rpc("submit_product_reviews", {
    p_token: data.token,
    p_reviews: data.reviews.map((r) => ({ product: r.product, rating: r.rating, comment: r.comment || undefined })),
    p_name: data.name || null,
    p_publish: data.publish,
  });
  if (error) {
    if (error.message !== "unavailable") reportError(error, { area: "product_reviews", action: "submit" });
    return { ok: false };
  }
  captureServerEvent("product_reviews_submitted", crypto.randomUUID(), { count: saved ?? 0, published: data.publish });
  return { ok: true };
}
