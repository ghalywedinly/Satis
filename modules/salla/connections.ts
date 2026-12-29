import "server-only";
import { deleteSallaTokens } from "@/lib/salla/client";
import type { SallaStore } from "@/lib/salla/client";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Locale } from "@/lib/i18n/routing";

/**
 * Links a Salla store to a business, after Salla confirmed the team may use it. Replaces the
 * business's previous store, if any. A store already linked to another business stays there:
 * it has to be disconnected there first.
 */
export async function linkStore(organizationId: string, store: SallaStore, locale: Locale): Promise<"connected" | "taken" | "error"> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return "error";
  const { data: existing } = await supabase.from("salla_connections").select("organization_id").eq("merchant_id", store.merchantId).maybeSingle();
  if (existing && existing.organization_id !== organizationId) return "taken";
  if (existing) {
    const { error } = await supabase.from("salla_connections").update({ store_name: store.name }).eq("merchant_id", store.merchantId);
    return error ? "error" : "connected";
  }
  const { data: previous } = await supabase.from("salla_connections").select("merchant_id").eq("organization_id", organizationId).maybeSingle();
  if (previous) {
    await supabase.from("salla_connections").delete().eq("organization_id", organizationId);
    await deleteSallaTokens(previous.merchant_id);
  }
  const { error } = await supabase.from("salla_connections").insert({ organization_id: organizationId, merchant_id: store.merchantId, store_name: store.name, locale });
  return error ? "error" : "connected";
}

/** The store removed the Satis app on Salla: forget its keys and its connection. */
export async function forgetStore(merchantId: number) {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return;
  await supabase.from("salla_connections").delete().eq("merchant_id", merchantId);
  await deleteSallaTokens(merchantId);
}
