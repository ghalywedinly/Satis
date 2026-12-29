import {
  AppWindow,
  BedDouble,
  Car,
  FerrisWheel,
  Scissors,
  ShoppingBag,
  ShoppingCart,
  Stethoscope,
  Store,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

/** Keys of `products.items` in locales/*\/products.json. */
export type ProductKey =
  | "stores"
  | "restaurants"
  | "retail"
  | "hotels"
  | "clinics"
  | "carServices"
  | "salons"
  | "entertainment"
  | "ecommerce"
  | "software";

/**
 * `art: true` means a hero illustration exists at public/product/scenes/<slug>-hero.webp (and, unless the page draws its own,
 * `<slug>-1|2|3.webp`, one per moment). `heroCrop` overrides which part of the hero image stays in view on wide screens,
 * and `heroBody` narrows the hero paragraph there when the illustration reaches into the text side. `heroDark` is for a
 * night illustration: the hero turns Ink with white text. `heroAr` means `<slug>-hero-ar.webp` exists, drawn for Arabic
 * (mirrored, with readable numbers), so the English image isn't flipped.
 */
export type ProductItem = {
  key: ProductKey;
  slug: string;
  Icon: LucideIcon;
  tone: string;
  art?: boolean;
  heroCrop?: string;
  heroBody?: string;
  heroDark?: boolean;
  heroAr?: boolean;
  /** `<slug>-hero-mobile.webp` (and `-mobile-ar` with heroAr) exists: a closer drawing for phones. */
  heroMobile?: boolean;
  /** `false`: only the hero is drawn, so the moments keep their icon tiles. */
  momentArt?: boolean;
};

/** Kinds of store, shown under Stores in the menu and on the Stores page. */
export const STORE_TYPES: ProductItem[] = [
  { key: "restaurants", slug: "restaurants-cafes", Icon: UtensilsCrossed, tone: "bg-zest text-ink", art: true },
  { key: "retail", slug: "retail", Icon: ShoppingBag, tone: "bg-ember text-ink", art: true, heroAr: true, heroMobile: true, momentArt: false },
  { key: "hotels", slug: "hotels-resorts", Icon: BedDouble, tone: "bg-mint text-ink", art: true, heroAr: true, heroMobile: true, momentArt: false },
  { key: "clinics", slug: "clinics", Icon: Stethoscope, tone: "bg-ultramarine text-white", art: true, heroAr: true, heroMobile: true, momentArt: false },
  { key: "carServices", slug: "car-services", Icon: Car, tone: "bg-zest text-ink", art: true, heroAr: true, heroMobile: true, momentArt: false },
  { key: "salons", slug: "salons-spas", Icon: Scissors, tone: "bg-ember text-ink", art: true, heroAr: true, heroMobile: true, momentArt: false },
  { key: "entertainment", slug: "entertainment-centres", Icon: FerrisWheel, tone: "bg-mint text-ink", art: true, heroAr: true, heroMobile: true, momentArt: false, heroDark: true },
];

/** The three product categories, in menu order. */
export const CATEGORIES: (ProductItem & { children?: ProductItem[] })[] = [
  { key: "stores", slug: "stores", Icon: Store, tone: "bg-zest text-ink", art: true, heroAr: true, heroMobile: true, momentArt: false, children: STORE_TYPES },
  { key: "ecommerce", slug: "ecommerce", Icon: ShoppingCart, tone: "bg-ember text-ink", art: true, heroAr: true, heroMobile: true, momentArt: false },
  { key: "software", slug: "software-apps", Icon: AppWindow, tone: "bg-ultramarine text-white", art: true, heroBody: "xl:max-w-[30ch]", heroDark: true, heroAr: true, heroMobile: true },
];

export const ALL_PRODUCTS: ProductItem[] = [...CATEGORIES, ...STORE_TYPES];

export const productBySlug = (slug: string) => ALL_PRODUCTS.find((p) => p.slug === slug);
