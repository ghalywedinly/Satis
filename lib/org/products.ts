import type { ProductLine } from "@/types/database";

/**
 * What each Satis product includes. A business belongs to one product (Stores, Online or Software)
 * and only sees that product's features: the menu hides the rest and their pages refuse to load.
 */
const FEATURES = {
  /** Thank-you discount codes for the next visit or order. */
  coupons: ["stores", "online"],
  /** Public Satis Score page, website badges and review widgets. */
  publicPage: ["stores", "online", "software"],
  /** Printable QR codes for each place. */
  qrCodes: ["stores"],
  /** A survey shown inside the company's own app, with customer details (plan, version...). */
  inAppWidget: ["software"],
  /** Rating requests sent to customers on WhatsApp after a visit or an order. */
  whatsapp: ["stores", "online"],
  /** Connect a Salla store: delivered orders get a WhatsApp rating request automatically. */
  salla: ["online"],
  /** Customers rate each product they bought; the store's product pages show the reviews. */
  productReviews: ["online"],
} as const satisfies Record<string, readonly ProductLine[]>;

export type Feature = keyof typeof FEATURES;

export function hasFeature(productLine: ProductLine, feature: Feature): boolean {
  return (FEATURES[feature] as readonly ProductLine[]).includes(productLine);
}

/**
 * Software businesses collect feedback at touchpoints (inside the app, after support...) rather than
 * at branches. Same data underneath; this picks the wording.
 */
export function placesNamespace(productLine: ProductLine): "locations" | "touchpoints" {
  return productLine === "software" ? "touchpoints" : "locations";
}
