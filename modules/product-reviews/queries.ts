import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ProductSummary = { product: string; name: string; image: string | null; ratings: number; score: number; comments: number };
export type RecentReview = {
  id: string;
  product: string;
  rating: number;
  comment: string | null;
  name: string | null;
  published: boolean;
  orderRef: string | null;
  at: string;
};

/** The period the page summarises. */
const DAYS = 90;
/** Enough for a busy store's quarter; summarised here rather than in SQL to keep it simple. */
const MAX_ROWS = 5000;

/** A business's product ratings over the last 90 days, per product, plus the newest reviews. Acts as the signed-in member (RLS). */
export async function getProductReviewsOverview(organizationId: string) {
  const supabase = await createSupabaseServerClient();
  const since = new Date(Date.now() - DAYS * 86_400_000).toISOString();
  const [{ data: rows }, { data: recent }, { data: connection }] = await Promise.all([
    supabase
      .from("product_reviews")
      .select("product_ref, product_name, product_image, rating, comment, publish_consent, public_hidden_at")
      .eq("organization_id", organizationId)
      .gte("submitted_at", since)
      .limit(MAX_ROWS),
    supabase
      .from("product_reviews")
      .select("id, product_name, rating, comment, reviewer_name, publish_consent, public_hidden_at, submitted_at, request:whatsapp_requests(order_ref)")
      .eq("organization_id", organizationId)
      .order("submitted_at", { ascending: false })
      .limit(12),
    supabase.from("salla_connections").select("show_product_reviews").eq("organization_id", organizationId).maybeSingle(),
  ]);

  const byProduct = new Map<string, ProductSummary & { total: number }>();
  let total = 0;
  let published = 0;
  for (const r of rows ?? []) {
    total += r.rating;
    const isPublished = r.publish_consent && !!r.comment && !r.public_hidden_at;
    if (isPublished) published++;
    const p = byProduct.get(r.product_ref) ?? { product: r.product_ref, name: r.product_name, image: r.product_image, ratings: 0, score: 0, comments: 0, total: 0 };
    p.ratings++;
    p.total += r.rating;
    if (isPublished) p.comments++;
    byProduct.set(r.product_ref, p);
  }
  const products: ProductSummary[] = [...byProduct.values()]
    .map(({ total: sum, ...p }) => ({ ...p, score: sum / p.ratings }))
    .sort((a, b) => b.ratings - a.ratings || b.score - a.score);

  return {
    connected: connection !== null,
    shown: connection?.show_product_reviews ?? false,
    ratings: rows?.length ?? 0,
    average: rows?.length ? total / rows.length : null,
    published,
    products,
    recent: (recent ?? []).map(
      (r): RecentReview => ({
        id: r.id,
        product: r.product_name,
        rating: r.rating,
        comment: r.comment,
        name: r.reviewer_name,
        published: r.publish_consent && !!r.comment && !r.public_hidden_at,
        orderRef: r.request?.order_ref ?? null,
        at: r.submitted_at,
      }),
    ),
  };
}
