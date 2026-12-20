import "server-only";
import { randomUUID } from "node:crypto";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/lib/i18n/routing";
import { DEFAULT_THEME, type Question, type SurveyDraft, type SurveyTemplate } from "./definition";

const OPTION_KEYS = ["service", "staff", "speed", "cleanliness", "value"] as const;
const DELIVERY_KEYS = ["time", "temperature", "packaging", "accuracy"] as const;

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
