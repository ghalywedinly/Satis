import "server-only";
import { reportError } from "@/lib/observability/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseAnonClient } from "@/lib/supabase/anon";
import { readReviewProducts, type ReviewProduct } from "./definition";

/** The products of the order behind a WhatsApp rating request that the customer hasn't rated yet. */
export async function getReviewProducts(token: string): Promise<ReviewProduct[]> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("get_review_products", { p_token: token });
  if (error) {
    reportError(error, { area: "product_reviews", action: "load" });
    return [];
  }
  return readReviewProducts(data);
}

export type PublicProductReviews = {
  ratings: number;
  score: number | null;
  /** Ratings with 1, 2, 3, 4 and 5 stars. */
  distribution: number[];
  items: { rating: number; name: string | null; comment: string; at: string }[];
};

/** What a Salla store's product page shows. Null when the store hasn't turned product reviews on. */
export async function getProductReviews(merchantId: number, product: string, limit: number): Promise<PublicProductReviews | null> {
  const supabase = createSupabaseAnonClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("get_product_reviews", { p_merchant_id: merchantId, p_product: product, p_limit: limit });
  if (error) {
    reportError(error, { area: "product_reviews", action: "public" });
    return null;
  }
  if (!data) return null;
  const d = data as { ratings?: number; score?: number | string | null; distribution?: number[]; items?: PublicProductReviews["items"] };
  return {
    ratings: Number(d.ratings ?? 0),
    score: d.score == null ? null : Number(d.score),
    distribution: Array.isArray(d.distribution) ? d.distribution.map(Number) : [0, 0, 0, 0, 0],
    items: Array.isArray(d.items) ? d.items : [],
  };
}
