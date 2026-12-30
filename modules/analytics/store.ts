import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Theme } from "@/modules/ai/taxonomy";
import type { DashboardFilters, Range } from "./period";

type Sums = { csatSum: number; csatCount: number };

/** Shape of get_store_dashboard (supabase/migrations/20261230100000_store_dashboard.sql). */
export type StoreDashboard = {
  today: Sums & { responses: number; usualByNow: number; usualCsatSum: number; usualCsatCount: number };
  waiting: { count: number; oldest: string | null };
  followUp: { count: number; seconds: number };
  /** Twelve seven-day weeks, oldest first; the last ends on the period's last day. */
  weeks: (Sums & { start: string; responses: number })[];
  branches: (Sums & {
    id: string;
    name: string;
    responses: number;
    previousCsatSum: number;
    previousCsatCount: number;
    waiting: number;
    followUpCount: number;
    followUpSeconds: number;
    /** The last eight weeks: [rating sum, ratings]. */
    weeks: [number, number][];
    topComplaint: Theme | null;
  })[];
  /** dow: 0 = Sunday … 6 = Saturday. startHour: 0, 3, … 21 (three-hour blocks). */
  shifts: { locationId: string; locationName: string; dow: number; startHour: number; negative: number; topComplaint: Theme | null }[];
};

export async function getStoreDashboard(organizationId: string, filters: DashboardFilters, range: Range): Promise<StoreDashboard> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_store_dashboard", {
    p_organization_id: organizationId,
    p_from: range.from.toISOString(),
    p_to: range.to.toISOString(),
    p_location_id: filters.location ?? null,
    p_survey_id: filters.survey ?? null,
  });
  if (error) throw error;
  return data as unknown as StoreDashboard;
}

const LOW = "id, csat_score, comment_text, submitted_at, location:locations(name)";

/** Unhappy customers nobody has followed up yet, oldest first. */
export async function getWaitingCustomers(organizationId: string, filters: DashboardFilters, range: Range, limit = 4) {
  const supabase = await createSupabaseServerClient();
  let q = supabase
    .from("survey_responses")
    .select(LOW)
    .eq("organization_id", organizationId)
    .eq("rating_sentiment", "negative")
    .eq("status", "new")
    .gte("submitted_at", range.from.toISOString())
    .lt("submitted_at", range.to.toISOString());
  if (filters.location) q = q.eq("location_id", filters.location);
  if (filters.survey) q = q.eq("survey_id", filters.survey);
  const { data } = await q.order("submitted_at", { ascending: true }).limit(limit);
  return data ?? [];
}

/** The latest low rating of the last hour that is still new, for the live alert. */
export async function getFreshLowRating(organizationId: string, filters: DashboardFilters) {
  const supabase = await createSupabaseServerClient();
  let q = supabase
    .from("survey_responses")
    .select(LOW)
    .eq("organization_id", organizationId)
    .eq("rating_sentiment", "negative")
    .eq("status", "new")
    .gte("submitted_at", new Date(Date.now() - 60 * 60 * 1000).toISOString());
  if (filters.location) q = q.eq("location_id", filters.location);
  const { data } = await q.order("submitted_at", { ascending: false }).limit(1).maybeSingle();
  return data;
}
