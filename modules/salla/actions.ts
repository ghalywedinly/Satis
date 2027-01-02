"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { fieldErrorsFrom, text, type ErrorKey, type FormState } from "@/lib/forms";
import type { Locale } from "@/lib/i18n/routing";
import { captureServerEvent } from "@/lib/observability/analytics";
import { getActiveMembership } from "@/lib/org/context";
import { hasFeature } from "@/lib/org/products";
import { can } from "@/lib/permissions";
import { readClaim } from "@/lib/salla/claim";
import { deleteSallaTokens, tokenKey } from "@/lib/salla/client";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { linkStore } from "./connections";
import { sallaSettingsSchema } from "./schemas";

export type SallaField = "linkId" | "delayDays" | "locale" | "autoSend" | "consent" | "showReviews" | "reviewPopups" | "storeSeal";

async function authorize(locale: Locale) {
  const user = await requireUser(locale);
  const membership = await getActiveMembership();
  if (!membership || !can(membership.role, "surveys.manage") || !hasFeature(membership.organization.product_line, "salla")) return null;
  return { user, organization: membership.organization };
}

/** Which survey the message links to, how long after delivery it goes out, and on or off. */
export async function saveSallaSettings(locale: Locale, _prev: FormState<SallaField>, formData: FormData): Promise<FormState<SallaField>> {
  const auth = await authorize(locale);
  if (!auth) return { status: "error", formError: "forbidden" };
  const fields: SallaField[] = ["linkId", "delayDays", "locale", "autoSend", "consent", "showReviews", "reviewPopups", "storeSeal"];
  const raw = Object.fromEntries(fields.map((f) => [f, text(formData, f)])) as Record<SallaField, string>;
  const parsed = sallaSettingsSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values: raw };
  const v = parsed.data;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("salla_connections")
    .update({ link_id: v.linkId || null, delay_days: v.delayDays, locale: v.locale, auto_send: v.autoSend === "on", show_product_reviews: v.showReviews === "on", show_review_popups: v.reviewPopups === "on", store_seal: v.storeSeal })
    .eq("organization_id", auth.organization.id)
    .select("id");
  if (error?.code === "23503") return { status: "error", fieldErrors: { linkId: "required" }, values: raw };
  if (error || !data?.length) return { status: "error", formError: error ? "generic" : "notFoundItem", values: raw };
  captureServerEvent("salla_settings_saved", auth.user.id, { organization_id: auth.organization.id, auto_send: v.autoSend === "on", delay_days: v.delayDays, show_reviews: v.showReviews === "on", review_popups: v.reviewPopups === "on", store_seal: v.storeSeal });
  refresh();
  return { status: "success" };
}

/** Disconnects the store and deletes Satis's access to it. Orders still waiting are not sent. */
export async function disconnectSalla(locale: Locale): Promise<ErrorKey | null> {
  const auth = await authorize(locale);
  if (!auth) return "forbidden";
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("salla_connections").delete().eq("organization_id", auth.organization.id).select("merchant_id");
  if (error) return "generic";
  if (data?.[0]) await deleteSallaTokens(data[0].merchant_id);
  refresh();
  return null;
}

/** Links a store that was installed from the Salla App Store to the current business. */
export async function linkClaimedStore(locale: Locale, claim: string): Promise<ErrorKey | null> {
  const auth = await authorize(locale);
  if (!auth) return "forbidden";
  const key = tokenKey();
  const store = key ? readClaim(claim, key) : null;
  if (!store) return "linkInvalid";
  const result = await linkStore(auth.organization.id, store, auth.organization.default_locale);
  if (result === "taken") return "sallaTaken";
  if (result === "error") return "generic";
  captureServerEvent("salla_connected", auth.user.id, { organization_id: auth.organization.id, from: "salla_app_store" });
  refresh();
  return null;
}
