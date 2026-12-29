import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const DAY = 86_400_000;

/** Requests sent (and not failed) in the last 30 days, and how many of them were answered. */
export async function whatsappStats(organizationId: string): Promise<{ sent: number; answered: number }> {
  const supabase = await createSupabaseServerClient();
  const since = new Date(Date.now() - 30 * DAY).toISOString();
  const base = () => supabase.from("whatsapp_requests").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).gte("created_at", since);
  const [sent, answered] = await Promise.all([base().neq("status", "failed"), base().eq("status", "answered")]);
  return { sent: sent.count ?? 0, answered: answered.count ?? 0 };
}
