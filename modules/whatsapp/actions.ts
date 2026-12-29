"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { fieldErrorsFrom, text, type FormState } from "@/lib/forms";
import type { Locale } from "@/lib/i18n/routing";
import { captureServerEvent } from "@/lib/observability/analytics";
import { getActiveMembership } from "@/lib/org/context";
import { hasFeature } from "@/lib/org/products";
import { can } from "@/lib/permissions";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sendRequestSchema } from "./schemas";
import { sendRatingRequest } from "./send";

export type SendField = "linkId" | "phone" | "locale" | "orderRef" | "consent";

/**
 * Sends a customer a WhatsApp message asking them to rate their visit or order, with a button to
 * the survey of the chosen location. The number is used to send, then forgotten: only its hash
 * and last 4 digits are kept.
 */
export async function sendWhatsAppRequest(locale: Locale, _prev: FormState<SendField>, formData: FormData): Promise<FormState<SendField>> {
  const user = await requireUser(locale);
  const membership = await getActiveMembership();
  if (!membership || !can(membership.role, "whatsapp.send") || !hasFeature(membership.organization.product_line, "whatsapp")) {
    return { status: "error", formError: "forbidden" };
  }
  const organization = membership.organization;
  // Echo back everything but the number, which shouldn't sit in the page after sending.
  const values = { linkId: text(formData, "linkId"), locale: text(formData, "locale"), orderRef: text(formData, "orderRef") };
  const parsed = sendRequestSchema.safeParse({ ...values, phone: text(formData, "phone"), consent: text(formData, "consent") });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values: { ...values, phone: text(formData, "phone") } };
  const input = parsed.data;

  if (!(await consumeRateLimit("whatsappSend", organization.id))) return { status: "error", formError: "rateLimited", values };
  const result = await sendRatingRequest({
    supabase: await createSupabaseServerClient(),
    organization,
    linkId: input.linkId,
    phone: input.phone,
    locale: input.locale,
    orderRef: input.orderRef || null,
    source: "manual",
  });
  const sent = "requestId" in result && !("error" in result);
  if ("error" in result) {
    if (result.error === "not_configured") return { status: "error", formError: "whatsappNotConfigured", values };
    if (result.error === "unavailable") return { status: "error", fieldErrors: { linkId: "required" }, values };
    if (result.error === "opted_out") return { status: "error", formError: "whatsappOptedOut", values };
    if (result.error === "recent") return { status: "error", formError: "whatsappRecent", values };
  }
  captureServerEvent("whatsapp_request_sent", user.id, { organization_id: organization.id, locale: input.locale, sent, with_order: Boolean(input.orderRef), source: "manual" });
  refresh();
  if (!sent) return { status: "error", formError: "whatsappSendFailed", values };
  return { status: "success", values: { linkId: values.linkId, locale: values.locale } };
}
