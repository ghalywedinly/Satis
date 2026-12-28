"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { captureServerEvent } from "@/lib/observability/analytics";
import { reportError } from "@/lib/observability/errors";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Coupon } from "@/modules/coupons/definition";
import { sendNegativeAlert } from "@/modules/notifications/alerts";
import { answersSchema } from "./schemas";

export type SubmitResult =
  | { ok: true; coupon?: Coupon; canPublish?: boolean }
  | { error: "generic" | "changed" | "rateLimited" | "unavailable" | "participant" | "alreadyAnswered" };

const inputSchema = z.object({
  code: z.string().regex(/^[A-Za-z0-9]{8,16}$/),
  versionId: z.uuid(),
  submissionId: z.uuid(),
  locale: z.enum(["ar", "en"]),
  answers: answersSchema,
  // Research studies that match participants: the code the participant entered.
  participantCode: z.string().max(60).optional(),
  // Software surveys: details the company's app passed in (plan, version...). Cleaned again by the database.
  context: z
    .record(z.string().regex(/^[a-z][a-z0-9_]{0,31}$/), z.string().max(120))
    .refine((c) => Object.keys(c).length <= 10)
    .optional(),
  // Opened from a WhatsApp rating request: its token, to mark the request answered.
  whatsappToken: z.string().regex(/^[A-Za-z0-9]{22}$/).optional(),
  // Honeypot: a hidden field people never fill in, but naive bots do.
  website: z.string().max(200),
});

function deviceType(userAgent: string | null): "mobile" | "tablet" | "desktop" {
  if (!userAgent) return "desktop";
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(userAgent)) return "tablet";
  if (/Mobi|iPhone|Android/i.test(userAgent)) return "mobile";
  return "desktop";
}

/** Public: records a customer's answers. Validated again, fully, by the database. */
export async function submitSurveyResponse(input: z.input<typeof inputSchema>): Promise<SubmitResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { error: "generic" };
  const data = parsed.data;

  // Filled-in honeypot means a bot: pretend it worked, store nothing. (No timing heuristic:
  // a fast but genuine customer must never lose their answers silently.)
  if (data.website !== "") return { ok: true };

  if (!(await consumeRateLimit("surveySubmit", `${await clientIp()}:${data.code}`))) return { error: "rateLimited" };

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    reportError(new Error("Survey submission needs SUPABASE_SECRET_KEY"), { area: "public-survey" });
    return { error: "generic" };
  }

  const device = deviceType((await headers()).get("user-agent"));
  const { data: responseId, error } = await supabase.rpc("submit_survey_response", {
    p_code: data.code,
    p_version_id: data.versionId,
    p_submission_id: data.submissionId,
    p_locale: data.locale,
    p_answers: data.answers,
    p_device_type: device,
    p_participant_code: data.participantCode,
    p_context: data.context,
  });
  if (error) {
    if (error.message === "survey_changed") return { error: "changed" };
    if (error.message === "survey_unavailable") return { error: "unavailable" };
    if (error.message === "invalid_participant") return { error: "participant" };
    if (error.message === "already_answered") return { error: "alreadyAnswered" };
    if (!["missing_answer", "invalid_answer"].includes(error.message)) reportError(error, { area: "public-survey" });
    return { error: "generic" };
  }

  captureServerEvent("survey_completed", data.submissionId, { locale: data.locale, device_type: device });
  // Unhappy customer? Tell the team, after the customer's thank-you screen is on its way.
  if (typeof responseId === "string") after(() => sendNegativeAlert(responseId));
  const token = data.whatsappToken;
  if (token && typeof responseId === "string") {
    after(async () => {
      const { error: linkError } = await supabase.rpc("link_whatsapp_answer", { p_token: token, p_response_id: responseId });
      if (linkError) reportError(linkError, { area: "whatsapp_answer" });
    });
  }

  // Offer to publish the comment on Satis Score when the business has its public page on.
  const { data: canPublish } = await supabase.rpc("can_publish_review", { p_submission_id: data.submissionId });

  // The reward, if the business offers one. Its failure must never lose the customer's answers.
  const { data: coupon, error: couponError } = await supabase.rpc("issue_coupon", { p_response_id: responseId });
  if (couponError) {
    reportError(couponError, { area: "coupons", action: "issue" });
    return { ok: true, canPublish: canPublish === true };
  }
  if (!coupon) return { ok: true, canPublish: canPublish === true };
  captureServerEvent("coupon_claimed", data.submissionId, { locale: data.locale });
  return { ok: true, coupon: coupon as unknown as Coupon, canPublish: canPublish === true };
}
