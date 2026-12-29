import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Locale } from "@/lib/i18n/routing";
import { reportError } from "@/lib/observability/errors";
import { lastFour } from "@/lib/whatsapp/phone";
import { WhatsAppSendError, getWhatsAppProvider, hashPhone, newRequestToken } from "@/lib/whatsapp/provider";
import type { Database } from "@/types/database";

/** Hours before the same customer can get another request from the same business. */
export const REPEAT_HOURS = 24;

export type SendFailure = "not_configured" | "unavailable" | "opted_out" | "recent" | "send_failed";

type Request = {
  /** The signed-in team member's client (manual sends) or the admin client (automatic sends). */
  supabase: SupabaseClient<Database>;
  organization: { id: string; name: string };
  linkId: string;
  /** International digits, from normalizePhone. */
  phone: string;
  locale: Locale;
  orderRef: string | null;
  source: "manual" | "salla";
};

/**
 * Sends one WhatsApp rating request and records it. The number is used to send, then forgotten:
 * only its hash and last 4 digits are kept.
 */
export async function sendRatingRequest(r: Request): Promise<{ requestId: string } | { error: SendFailure; requestId?: string }> {
  const provider = getWhatsAppProvider();
  if (!provider) return { error: "not_configured" };

  const { data: link } = await r.supabase
    .from("survey_links")
    .select("id, public_code, is_active, survey_id")
    .eq("id", r.linkId)
    .eq("organization_id", r.organization.id)
    .maybeSingle();
  const { data: survey } = link ? await r.supabase.from("surveys").select("status, locales, default_locale").eq("id", link.survey_id).maybeSingle() : { data: null };
  if (!link || !survey || !link.is_active || survey.status !== "published") return { error: "unavailable" };

  const phoneHash = hashPhone(r.phone);
  const { data: optedOut } = await r.supabase.rpc("whatsapp_opted_out", { p_phone_hash: phoneHash });
  if (optedOut) return { error: "opted_out" };
  const { count: recent } = await r.supabase
    .from("whatsapp_requests")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", r.organization.id)
    .eq("phone_hash", phoneHash)
    .neq("status", "failed")
    .gte("created_at", new Date(Date.now() - REPEAT_HOURS * 3600_000).toISOString());
  if (recent) return { error: "recent" };

  // The survey in the customer's language when it has one, else its own default.
  const surveyLocale = ((survey.locales ?? []) as Locale[]).includes(r.locale) ? r.locale : (survey.default_locale as Locale);
  const token = newRequestToken();
  const surveyPath = `${link.public_code}${surveyLocale === survey.default_locale ? "" : `/${surveyLocale}`}?w=${token}`;

  let messageId: string | null = null;
  let failure: string | null = null;
  try {
    ({ messageId } = await provider.send({ to: r.phone, locale: r.locale, business: r.organization.name, surveyPath }));
  } catch (error) {
    failure = error instanceof WhatsAppSendError ? error.reason : "send_failed";
    reportError(error, { area: "whatsapp_send", source: r.source });
  }

  const { data: row, error } = await r.supabase
    .from("whatsapp_requests")
    .insert({
      organization_id: r.organization.id,
      link_id: link.id,
      token,
      phone_hash: phoneHash,
      phone_last4: lastFour(r.phone),
      locale: r.locale,
      order_ref: r.orderRef,
      status: messageId ? "sent" : "failed",
      source: r.source,
      provider_message_id: messageId,
      failure,
    })
    .select("id")
    .single();
  if (error) reportError(error, { area: "whatsapp_record", source: r.source });
  if (!messageId) return { error: "send_failed", requestId: row?.id };
  return { requestId: row?.id ?? "" };
}
