import { z } from "zod";
import type { BusinessType, ProductLine } from "@/types/database";

export const BUSINESS_TYPES: BusinessType[] = [
  "restaurant", "cafe", "retail", "clinic", "beauty", "hotel", "gym", "entertainment", "other",
];

export const PRODUCT_LINES: ProductLine[] = ["stores", "online", "software"];

const name = z.string().trim().min(1, "required").max(120, "tooLong");

export const createOrganizationSchema = z.object({
  productLine: z.enum(PRODUCT_LINES, "required"),
  name,
  businessType: z.enum(BUSINESS_TYPES, "required"),
  locationName: name,
  locationCity: z.string().trim().max(80, "tooLong"),
});

export const updateOrganizationSchema = z.object({
  name,
  businessType: z.enum(BUSINESS_TYPES, "required"),
  defaultLocale: z.enum(["ar", "en"], "required"),
  // The Satis Score goal, 1 to 5 with one decimal.
  scoreGoal: z.coerce.number("goalRange").min(1, "goalRange").max(5, "goalRange").transform((v) => Math.round(v * 10) / 10),
});
