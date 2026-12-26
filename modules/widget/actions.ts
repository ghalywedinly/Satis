"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { fieldErrorsFrom, type ErrorKey, type ValidationKey } from "@/lib/forms";
import type { Locale } from "@/lib/i18n/routing";
import { captureServerEvent } from "@/lib/observability/analytics";
import { getActiveMembership } from "@/lib/org/context";
import { hasFeature } from "@/lib/org/products";
import { can } from "@/lib/permissions";
import { dbErrorKey } from "@/lib/supabase/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CAP_DAYS, ruleSchema } from "./rules";

export type RuleResult = { ok: true } | { ok: false; error?: ErrorKey; fieldErrors?: Partial<Record<string, ValidationKey>> };

async function authorize(locale: Locale, permission: "surveys.manage" | "organization.edit") {
  const user = await requireUser(locale);
  const membership = await getActiveMembership();
  if (!membership || !can(membership.role, permission) || !hasFeature(membership.organization.product_line, "inAppWidget")) return null;
  return { user, organizationId: membership.organization.id };
}

/** Saves when a touchpoint's survey appears in the app, for whom, where and how often. Managers and above. */
export async function saveWidgetRule(locale: Locale, linkId: string, input: unknown): Promise<RuleResult> {
  const auth = await authorize(locale, "surveys.manage");
  if (!auth) return { ok: false, error: "forbidden" };
  if (!z.uuid().safeParse(linkId).success) return { ok: false, error: "notFoundItem" };
  const parsed = ruleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  const rule = parsed.data;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("survey_links")
    .update({
      widget_trigger: rule.trigger,
      widget_delay: rule.delay,
      widget_event: rule.event,
      widget_audience: rule.audience,
      widget_page: rule.page,
      widget_repeat_days: rule.repeatDays,
      widget_sample: rule.sample,
    })
    .eq("id", linkId)
    .eq("organization_id", auth.organizationId)
    .select("id");
  if (error || !data?.length) return { ok: false, error: error ? dbErrorKey(error) : "notFoundItem" };

  captureServerEvent("widget_rule_saved", auth.user.id, {
    organization_id: auth.organizationId,
    trigger: rule.trigger,
    conditions: rule.audience.length,
    sample: rule.sample,
  });
  refresh();
  return { ok: true };
}

/** The business-wide limit: at most one survey per customer every this many days. Admins and above. */
export async function saveWidgetCap(locale: Locale, days: number): Promise<RuleResult> {
  const auth = await authorize(locale, "organization.edit");
  if (!auth) return { ok: false, error: "forbidden" };
  if (!(CAP_DAYS as readonly number[]).includes(days)) return { ok: false, error: "forbidden" };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("organizations").update({ widget_cap_days: days }).eq("id", auth.organizationId).select("id");
  if (error || !data?.length) return { ok: false, error: error ? dbErrorKey(error) : "forbidden" };
  refresh();
  return { ok: true };
}
