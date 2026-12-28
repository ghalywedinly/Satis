import { z } from "zod";
import { normalizePhone } from "@/lib/whatsapp/phone";

export const sendRequestSchema = z.object({
  linkId: z.uuid("required"),
  phone: z
    .string()
    .trim()
    .min(1, "required")
    .transform((v, ctx) => {
      const phone = normalizePhone(v);
      if (!phone) ctx.addIssue({ code: "custom", message: "phone" });
      return phone ?? "";
    }),
  locale: z.enum(["ar", "en"]),
  orderRef: z.string().trim().max(60, "tooLong"),
  // The customer agreed, at the till or at checkout, to get this one message.
  consent: z.literal("on", "consentRequired"),
});
