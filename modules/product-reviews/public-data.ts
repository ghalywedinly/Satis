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
  /** The AI summary of published comments, when there are enough. */
  summary: { ar: SummaryText; en: SummaryText } | null;
};

export type SummaryText = { summary: string; pros: string[]; cons: string[] };

function readSummaryText(value: unknown): SummaryText | null {
  const v = value as Partial<SummaryText> | null;
  if (!v || typeof v.summary !== "string" || !v.summary) return null;
  const list = (x: unknown) => (Array.isArray(x) ? x.filter((i): i is string => typeof i === "string").slice(0, 3) : []);
  return { summary: v.summary, pros: list(v.pros), cons: list(v.cons) };
}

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
  const d = data as { ratings?: number; score?: number | string | null; distribution?: number[]; items?: PublicProductReviews["items"]; summary?: { ar?: unknown; en?: unknown } | null };
  const ar = readSummaryText(d.summary?.ar);
  const en = readSummaryText(d.summary?.en);
  return {
    ratings: Number(d.ratings ?? 0),
    score: d.score == null ? null : Number(d.score),
    distribution: Array.isArray(d.distribution) ? d.distribution.map(Number) : [0, 0, 0, 0, 0],
    items: Array.isArray(d.items) ? d.items : [],
    summary: ar && en ? { ar, en } : null,
  };
}

export type PublicStoreReviews = {
  seal: "off" | "hero" | "section";
  popups: boolean;
  ratings: number;
  score: number | null;
  /** Rated orders, and those rated 4 or 5 on average. */
  orders: number;
  satisfied: number;
  recent: { product: string; image: string | null; rating: number; name: string | null; comment: string; at: string }[];
};

/** What a Salla store shows on every page: the homepage seal and pop-up reviews. Null when both are off. */
export async function getStoreReviews(merchantId: number): Promise<PublicStoreReviews | null> {
  const supabase = createSupabaseAnonClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("get_store_reviews", { p_merchant_id: merchantId });
  if (error) {
    reportError(error, { area: "product_reviews", action: "store" });
    return null;
  }
  if (!data) return null;
  const d = data as Partial<Omit<PublicStoreReviews, "score">> & { score?: number | string | null };
  return {
    seal: d.seal === "hero" || d.seal === "section" ? d.seal : "off",
    popups: d.popups === true,
    ratings: Number(d.ratings ?? 0),
    score: d.score == null ? null : Number(d.score),
    orders: Number(d.orders ?? 0),
    satisfied: Number(d.satisfied ?? 0),
    recent: Array.isArray(d.recent) ? d.recent : [],
  };
}
