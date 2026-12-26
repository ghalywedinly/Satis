import type { Locale } from "@/lib/i18n/routing";
import type { ProductLine } from "@/types/database";

/**
 * The survey content model, shared by the builder, the server and the public survey page.
 * Dependency-free on purpose: the public page imports it, so it must stay tiny.
 * Validation schemas live in ./schemas (server and builder only). The database validates
 * answers against the same shape (see submit_survey_response).
 */

export const QUESTION_TYPES = ["rating", "nps", "single_choice", "multiple_choice", "text"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const LIMITS = { questions: 10, options: 10, title: 200, option: 80, thankYou: 300, answerText: 1000 } as const;

export type LocalizedText = { ar?: string; en?: string };
export type Option = { id: string; label: LocalizedText };

type Base = { id: string; required: boolean; title: LocalizedText };
export type Question =
  | (Base & { type: "rating"; role?: "csat" | null })
  | (Base & { type: "nps" })
  | (Base & { type: "single_choice"; options: Option[] })
  | (Base & { type: "multiple_choice"; options: Option[] })
  | (Base & { type: "text" });
export type ChoiceQuestion = Extract<Question, { type: "single_choice" | "multiple_choice" }>;

/** Brand accents a survey can use for its buttons, selections and rating scale, or a custom colour. */
export const ACCENTS = ["ultramarine", "ember", "mint", "grape", "ink"] as const;
/** Page grounds: brand Sand, plain white, dark Ink, a soft tint of the accent, or a custom colour. */
export const BACKGROUNDS = ["sand", "white", "ink", "tint"] as const;
/** How 1–5 rating questions look. All of them answer with the same 1–5 number. */
export const RATING_STYLES = ["slices", "stars", "faces", "numbers", "hearts"] as const;
/** Typefaces for the survey, each covering Arabic and English. "satis" is the brand pairing. */
export const SURVEY_FONTS = ["satis", "cairo", "tajawal", "plex", "almarai", "kufi", "naskh"] as const;
export const LOGO_POSITIONS = ["start", "center", "end"] as const;
export const LOGO_SIZES = ["sm", "md", "lg"] as const;
/** A logo is embedded in the survey as a small image (resized in the browser before saving). */
export const LOGO_MAX_LENGTH = 400_000;

export type SurveyFont = (typeof SURVEY_FONTS)[number];
export type SurveyLogo = { src: string; position: (typeof LOGO_POSITIONS)[number]; size: (typeof LOGO_SIZES)[number] };

export type SurveyTheme = {
  accent: (typeof ACCENTS)[number] | "custom";
  background: (typeof BACKGROUNDS)[number] | "custom";
  ratingStyle: (typeof RATING_STYLES)[number];
  /** "#RRGGBB", used when accent is "custom". */
  accentColor?: string;
  /** "#RRGGBB", used when background is "custom". */
  backgroundColor?: string;
  font?: SurveyFont;
  logo?: SurveyLogo | null;
};

export const DEFAULT_THEME: SurveyTheme = { accent: "ink", background: "sand", ratingStyle: "slices" };

/** Ready-made looks the builder offers as a starting point. They keep the survey's font and logo. */
export const THEME_PRESETS = {
  classic: DEFAULT_THEME,
  warm: { accent: "ember", background: "tint", ratingStyle: "faces" },
  fresh: { accent: "mint", background: "white", ratingStyle: "stars" },
  night: { accent: "ink", background: "ink", ratingStyle: "numbers" },
  playful: { accent: "grape", background: "tint", ratingStyle: "hearts" },
} as const satisfies Record<string, SurveyTheme>;
export type ThemePreset = keyof typeof THEME_PRESETS;

/** Ready-made surveys a team can start from (modules/surveys/template.ts). */
export const SURVEY_TEMPLATES = ["visit", "delivery", "nps", "product", "appNps", "feature", "support", "onboarding", "fit", "cancel"] as const;
export type SurveyTemplate = (typeof SURVEY_TEMPLATES)[number];

/** Which templates each product offers; the first is what "Create survey" starts from. */
export const TEMPLATES_BY_PRODUCT = {
  stores: ["visit", "delivery", "nps", "product"],
  online: ["visit", "delivery", "nps", "product"],
  software: ["appNps", "feature", "support", "onboarding", "fit", "cancel"],
} as const satisfies Record<ProductLine, readonly SurveyTemplate[]>;

export const templatesFor = (productLine: ProductLine): readonly SurveyTemplate[] => TEMPLATES_BY_PRODUCT[productLine];

/** The theme to render, filling gaps from older versions published before themes existed. */
export const themeOf = (theme: Partial<SurveyTheme> | undefined): SurveyTheme => ({ ...DEFAULT_THEME, ...theme });

/** What the builder saves. Text may be incomplete while editing; publishing checks completeness. */
export type SurveyDraft = {
  name: string;
  locales: Locale[];
  defaultLocale: Locale;
  questions: Question[];
  thankYou: LocalizedText;
  theme: SurveyTheme;
};

/** The frozen, published form of a survey (survey_versions.definition). */
export type SurveyDefinition = {
  questions: Question[];
  thankYou: LocalizedText;
  locales: Locale[];
  defaultLocale: Locale;
  /** Absent on versions published before survey design existed. */
  theme?: Partial<SurveyTheme>;
};

export type PublishIssue =
  | { kind: "noQuestions" }
  | { kind: "missingTitle"; questionIndex: number; locale: Locale }
  | { kind: "tooFewOptions"; questionIndex: number }
  | { kind: "missingOption"; questionIndex: number; optionIndex: number; locale: Locale };

/** Everything that must be filled in, in every enabled language, before customers can see it. */
export function publishIssues(draft: SurveyDraft): PublishIssue[] {
  const issues: PublishIssue[] = [];
  if (draft.questions.length === 0) issues.push({ kind: "noQuestions" });
  draft.questions.forEach((question, questionIndex) => {
    for (const locale of draft.locales) {
      if (!question.title[locale]?.trim()) issues.push({ kind: "missingTitle", questionIndex, locale });
    }
    if (question.type === "single_choice" || question.type === "multiple_choice") {
      if (question.options.length < 2) issues.push({ kind: "tooFewOptions", questionIndex });
      question.options.forEach((option, optionIndex) => {
        for (const locale of draft.locales) {
          if (!option.label[locale]?.trim()) issues.push({ kind: "missingOption", questionIndex, optionIndex, locale });
        }
      });
    }
  });
  return issues;
}

/** Text in the requested language, falling back to the survey's default. */
export const textIn = (text: LocalizedText, locale: Locale, fallback: Locale) => text[locale]?.trim() || text[fallback]?.trim() || "";

/** Pre- or post-survey of a research study; matched studies ask each participant for a code. */
export type SurveyStudy = { phase: "pre" | "post"; matchParticipants: boolean };

/**
 * A participant code as stored ("p-014 " → "P-014"): Western digits, no spaces, upper case.
 * Returns null when it can't be a code (letters, digits, "-" and "_", up to 40 characters).
 */
export function normalizeParticipantCode(raw: string): string | null {
  const code = raw
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0))
    .replace(/\s+/g, "")
    .toUpperCase();
  return /^[A-Z0-9_-]{1,40}$/.test(code) ? code : null;
}

/** One answer per question id, in the shape submit_survey_response expects. */
export type Answer = { number: number } | { options: string[] } | { text: string };
export type Answers = Record<string, Answer>;

/** Client-side check before submitting: which required questions are still unanswered. */
export function unansweredRequired(questions: Question[], answers: Answers): string[] {
  return questions
    .filter((q) => q.required)
    .filter((q) => {
      const a = answers[q.id];
      if (!a) return true;
      if ("text" in a) return a.text.trim() === "";
      if ("options" in a) return a.options.length === 0;
      return false;
    })
    .map((q) => q.id);
}
