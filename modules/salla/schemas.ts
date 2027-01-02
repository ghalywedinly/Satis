import { z } from "zod";

export const DELAY_DAYS = [0, 1, 2, 3, 5, 7] as const;
/** Where the Satis seal goes on the store's homepage. */
export const STORE_SEALS = ["off", "hero", "section"] as const;

export const sallaSettingsSchema = z
  .object({
    linkId: z.union([z.literal(""), z.uuid()]),
    delayDays: z.coerce.number().refine((v) => (DELAY_DAYS as readonly number[]).includes(v), "required"),
    locale: z.enum(["ar", "en"]),
    autoSend: z.enum(["on", ""]),
    consent: z.enum(["on", ""]),
    showReviews: z.enum(["on", ""]),
    reviewPopups: z.enum(["on", ""]),
    storeSeal: z.enum(STORE_SEALS),
  })
  .superRefine((v, ctx) => {
    if (v.autoSend === "on" && v.linkId === "") ctx.addIssue({ code: "custom", path: ["linkId"], message: "required" });
    if (v.autoSend === "on" && v.consent !== "on") ctx.addIssue({ code: "custom", path: ["consent"], message: "consentOrders" });
  });
