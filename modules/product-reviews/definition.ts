/** A product from the customer's order, waiting for their rating. */
export type ReviewProduct = { product: string; name: string; image: string | null };

/** Reads what get_review_products returns, keeping only well-formed products. */
export function readReviewProducts(value: unknown): ReviewProduct[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((p) => {
    const item = p as { product?: unknown; name?: unknown; image?: unknown };
    if (typeof item.product !== "string" || typeof item.name !== "string") return [];
    return [{ product: item.product, name: item.name, image: typeof item.image === "string" ? item.image : null }];
  });
}
