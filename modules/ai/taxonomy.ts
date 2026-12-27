import type { ProductLine } from "@/types/database";

/**
 * The themes AI can tag a comment with. Fixed lists, so mentions can be counted across
 * businesses and periods and shown in both languages (locales/{ar,en}/ai.json → themes).
 * Stores and online shops share one list; software companies have their own.
 * Changing them is a product decision: add keys, don't rename them.
 */
export const PLACE_THEMES = [
  "staff",
  "speed",
  "cleanliness",
  "quality",
  "price",
  "atmosphere",
  "facilities",
  "booking",
  "parking",
  "other",
] as const;

export const SOFTWARE_THEMES = [
  "ease_of_use",
  "reliability",
  "performance",
  "features",
  "support",
  "onboarding",
  "integrations",
  "price",
  "other",
] as const;

/** Every theme key, for validating stored values and URL filters. */
export const THEMES = [...PLACE_THEMES, "ease_of_use", "reliability", "performance", "features", "support", "onboarding", "integrations"] as const;

export type Theme = (typeof THEMES)[number];

export const isTheme = (value: string): value is Theme => (THEMES as readonly string[]).includes(value);

/** The themes a business's comments are tagged with. */
export const themesFor = (productLine: ProductLine): readonly Theme[] => (productLine === "software" ? SOFTWARE_THEMES : PLACE_THEMES);

export const SENTIMENTS = ["positive", "neutral", "negative", "mixed"] as const;
export type AiSentiment = (typeof SENTIMENTS)[number];
