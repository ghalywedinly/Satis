import "server-only";
import { randomUUID } from "node:crypto";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/lib/i18n/routing";
import { DEFAULT_THEME, type Question, type SurveyDraft, type SurveyTemplate } from "./definition";

const OPTION_KEYS = ["service", "staff", "speed", "cleanliness", "value"] as const;
const DELIVERY_KEYS = ["time", "temperature", "packaging", "accuracy"] as const;
const FREQUENCY_KEYS = ["daily", "weekly", "rarely", "first"] as const;
const SOLVED_KEYS = ["yes", "partly", "no"] as const;
const BLOCKER_KEYS = ["setup", "understanding", "feature", "pricing", "nothing"] as const;
const FIT_KEYS = ["very", "somewhat", "not"] as const;
const CANCEL_KEYS = ["price", "feature", "hard", "switching", "noNeed"] as const;

/** A ready-made survey, written in both languages, that new surveys start from. Post-visit by default. */
export async function buildTemplateDraft(defaultLocale: Locale, template: SurveyTemplate = "visit"): Promise<SurveyDraft> {
  const [ar, en] = await Promise.all([
    getTranslations({ locale: "ar", namespace: "surveyTemplate" }),
    getTranslations({ locale: "en", namespace: "surveyTemplate" }),
  ]);
  const both = (key: Parameters<typeof ar>[0]) => ({ ar: ar(key), en: en(key) });
  const choice = (key: Parameters<typeof ar>[0]) => ({ id: randomUUID(), label: both(key) });
  const name = (key: Parameters<typeof ar>[0]) => (defaultLocale === "ar" ? ar : en)(key);
  const base = { locales: ["ar", "en"] as Locale[], defaultLocale, thankYou: both("thankYou"), theme: DEFAULT_THEME };

  // ───── Software and apps ─────
  if (template === "appNps") {
    const questions: Question[] = [
      { id: randomUUID(), type: "nps", required: true, title: both("software.appNps.nps") },
      { id: randomUUID(), type: "text", required: false, title: both("software.appNps.reason") },
    ];
    return { ...base, name: name("software.appNps.name"), thankYou: both("software.thankYou"), questions };
  }
  if (template === "feature") {
    const questions: Question[] = [
      { id: randomUUID(), type: "rating", required: true, role: "csat", title: both("software.feature.rating") },
      { id: randomUUID(), type: "single_choice", required: false, title: both("software.feature.often"), options: FREQUENCY_KEYS.map((key) => choice(`software.feature.options.${key}`)) },
      { id: randomUUID(), type: "text", required: false, title: both("software.feature.comment") },
    ];
    return { ...base, name: name("software.feature.name"), thankYou: both("software.thankYou"), questions };
  }
  if (template === "support") {
    const questions: Question[] = [
      { id: randomUUID(), type: "rating", required: true, role: "csat", title: both("software.support.rating") },
      { id: randomUUID(), type: "single_choice", required: false, title: both("software.support.solved"), options: SOLVED_KEYS.map((key) => choice(`software.support.options.${key}`)) },
      { id: randomUUID(), type: "text", required: false, title: both("software.support.comment") },
    ];
    return { ...base, name: name("software.support.name"), thankYou: both("software.thankYou"), questions };
  }
  if (template === "onboarding") {
    const questions: Question[] = [
      { id: randomUUID(), type: "rating", required: true, role: "csat", title: both("software.onboarding.rating") },
      { id: randomUUID(), type: "multiple_choice", required: false, title: both("software.onboarding.blockers"), options: BLOCKER_KEYS.map((key) => choice(`software.onboarding.options.${key}`)) },
      { id: randomUUID(), type: "text", required: false, title: both("software.onboarding.comment") },
    ];
    return { ...base, name: name("software.onboarding.name"), thankYou: both("software.thankYou"), questions };
  }
  if (template === "fit") {
    const questions: Question[] = [
      { id: randomUUID(), type: "single_choice", required: true, title: both("software.fit.feel"), options: FIT_KEYS.map((key) => choice(`software.fit.options.${key}`)) },
      { id: randomUUID(), type: "text", required: false, title: both("software.fit.benefit") },
      { id: randomUUID(), type: "text", required: false, title: both("software.fit.improve") },
    ];
    return { ...base, name: name("software.fit.name"), thankYou: both("software.thankYou"), questions };
  }
  if (template === "cancel") {
    const questions: Question[] = [
      { id: randomUUID(), type: "single_choice", required: true, title: both("software.cancel.reason"), options: CANCEL_KEYS.map((key) => choice(`software.cancel.options.${key}`)) },
      { id: randomUUID(), type: "text", required: false, title: both("software.cancel.better") },
    ];
    return { ...base, name: name("software.cancel.name"), thankYou: both("software.cancel.thankYou"), questions };
  }

  if (template === "delivery") {
    const questions: Question[] = [
      { id: randomUUID(), type: "rating", required: true, role: "csat", title: both("delivery.rating") },
      { id: randomUUID(), type: "single_choice", required: false, title: both("delivery.onTime"), options: [choice("delivery.yes"), choice("delivery.no")] },
      { id: randomUUID(), type: "multiple_choice", required: false, title: both("delivery.improve"), options: DELIVERY_KEYS.map((key) => choice(`delivery.options.${key}`)) },
      { id: randomUUID(), type: "text", required: false, title: both("delivery.comment") },
    ];
    return { ...base, name: name("delivery.name"), questions };
  }
  if (template === "nps") {
    const questions: Question[] = [
      { id: randomUUID(), type: "nps", required: true, title: both("npsOnly.nps") },
      { id: randomUUID(), type: "text", required: false, title: both("npsOnly.reason") },
    ];
    return { ...base, name: name("npsOnly.name"), questions };
  }
  if (template === "product") {
    const questions: Question[] = [
      { id: randomUUID(), type: "rating", required: true, role: "csat", title: both("product.rating") },
      { id: randomUUID(), type: "single_choice", required: false, title: both("product.again"), options: [choice("product.yes"), choice("product.maybe"), choice("product.no")] },
      { id: randomUUID(), type: "text", required: false, title: both("product.comment") },
    ];
    return { ...base, name: name("product.name"), questions };
  }

  return {
    name: name("name"),
    locales: ["ar", "en"],
    defaultLocale,
    questions: [
      { id: randomUUID(), type: "rating", required: true, role: "csat", title: both("rating") },
      {
        id: randomUUID(),
        type: "multiple_choice",
        required: false,
        title: both("liked"),
        options: OPTION_KEYS.map((key) => ({ id: randomUUID(), label: both(`options.${key}`) })),
      },
      { id: randomUUID(), type: "nps", required: false, title: both("nps") },
      { id: randomUUID(), type: "text", required: false, title: both("comment") },
    ],
    thankYou: both("thankYou"),
    theme: DEFAULT_THEME,
  };
}
