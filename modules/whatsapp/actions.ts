"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { fieldErrorsFrom, text, type FormState } from "@/lib/forms";
import type { Locale } from "@/lib/i18n/routing";
import { captureServerEvent } from "@/lib/observability/analytics";
import { reportError } from "@/lib/observability/errors";
import { getActiveMembership } from "@/lib/org/context";
import { hasFeature } from "@/lib/org/products";
import { can } from "@/lib/permissions";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { WhatsAppSendError, getWhatsAppProvider, hashPhone, newRequestToken } from "@/lib/whatsapp/provider";
import { lastFour } from "@/lib/whatsapp/phone";
import { sendRequestSchema } from "./schemas";

export type SendField = "linkId" | "phone" | "locale" | "orderRef" | "consent";

/** Hours before the same customer can get another request from the same business. */
const REPEAT_HOURS = 24;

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

  const provider = getWhatsAppProvider();
  if (!provider) return { status: "error", formError: "whatsappNotConfigured", values };

  const supabase = await createSupabaseServerClient();
  const { data: link } = await supabase
    .from("survey_links")
    .select("id, public_code, is_active, survey_id")
    .eq("id", input.linkId)
    .eq("organization_id", organization.id)
    .maybeSingle();
  const { data: survey } = link
    ? await supabase.from("surveys").select("status, locales, default_locale").eq("id", link.survey_id).maybeSingle()
    : { data: null };
  if (!link || !survey || !link.is_active || survey.status !== "published") return { status: "error", fieldErrors: { linkId: "required" }, values };

  const phoneHash = hashPhone(input.phone);
  const { data: optedOut } = await supabase.rpc("whatsapp_opted_out", { p_phone_hash: phoneHash });
  if (optedOut) return { status: "error", formError: "whatsappOptedOut", values };
  const { count: recent } = await supabase
    .from("whatsapp_requests")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", organization.id)
    .eq("phone_hash", phoneHash)
    .neq("status", "failed")
    .gte("created_at", new Date(Date.now() - REPEAT_HOURS * 3600_000).toISOString());
  if (recent) return { status: "error", formError: "whatsappRecent", values };
  if (!(await consumeRateLimit("whatsappSend", organization.id))) return { status: "error", formError: "rateLimited", values };

  // The survey in the customer's language when it has one, else its own default.
  const surveyLocales = (survey.locales ?? []) as Locale[];
  const surveyLocale = surveyLocales.includes(input.locale) ? input.locale : (survey.default_locale as Locale);
  const token = newRequestToken();
  const surveyPath = `${link.public_code}${surveyLocale === survey.default_locale ? "" : `/${surveyLocale}`}?w=${token}`;

  let messageId: string | null = null;
  let failure: string | null = null;
  try {
    ({ messageId } = await provider.send({ to: input.phone, locale: input.locale, business: organization.name, surveyPath }));
  } catch (error) {
    failure = error instanceof WhatsAppSendError ? error.reason : "send_failed";
    reportError(error, { area: "whatsapp_send" });
  }

  const { error } = await supabase.from("whatsapp_requests").insert({
    organization_id: organization.id,
    link_id: link.id,
    token,
    phone_hash: phoneHash,
    phone_last4: lastFour(input.phone),
    locale: input.locale,
    order_ref: input.orderRef || null,
    status: messageId ? "sent" : "failed",
    provider_message_id: messageId,
    failure,
  });
  if (error) reportError(error, { area: "whatsapp_record" });

  captureServerEvent("whatsapp_request_sent", user.id, { organization_id: organization.id, locale: input.locale, sent: Boolean(messageId), with_order: Boolean(input.orderRef) });
  refresh();
  if (!messageId) return { status: "error", formError: "whatsappSendFailed", values };
  return { status: "success", values: { linkId: values.linkId, locale: values.locale } };
}
