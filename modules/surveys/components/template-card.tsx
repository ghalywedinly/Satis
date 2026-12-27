"use client";

import { useState, useTransition } from "react";
import { Loader2, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { FormAlert } from "@/components/forms/form-alert";
import type { ErrorKey } from "@/lib/forms";
import type { Locale } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";
import { createSurvey } from "../actions";
import type { QuestionType, SurveyTemplate } from "../definition";

/** The four brand colours, rotated across each product's templates (text on Ultramarine is white, on the others Ink). */
const TONE: Record<SurveyTemplate, string> = {
  visit: "bg-zest text-ink",
  delivery: "bg-ember text-ink",
  nps: "bg-mint text-ink",
  product: "bg-ultramarine text-white",
  appNps: "bg-zest text-ink",
  feature: "bg-ember text-ink",
  support: "bg-mint text-ink",
  onboarding: "bg-ultramarine text-white",
  fit: "bg-zest text-ink",
  cancel: "bg-ember text-ink",
};

/** A miniature of the template's first question, drawn as an outlined card with a hard Ink shadow. */
function Preview({ kind, question, choices }: { kind: QuestionType; question: string; choices: string[] }) {
  return (
    <span className="flex w-full max-w-52 flex-col gap-2 rounded-tile border-[3px] border-ink bg-white p-3 text-start text-[13px] font-semibold text-ink shadow-[6px_6px_0_#0B0D12]">
      <span className="line-clamp-2">{question}</span>
      {kind === "nps" ? (
        <span dir="ltr" className="flex gap-0.5">
          {Array.from({ length: 11 }, (_, n) => (
            <span key={n} className={cn("h-4 flex-1 rounded-xs", n <= 6 ? "bg-ember" : n <= 8 ? "bg-zest" : "bg-mint")} />
          ))}
        </span>
      ) : choices.length > 0 ? (
        <span className="flex flex-wrap gap-1.5">
          {choices.map((c) => (
            <span key={c} className="rounded-sm border border-ink-100 px-2 py-0.5 text-xs font-medium">
              {c}
            </span>
          ))}
        </span>
      ) : kind === "rating" ? (
        <span className="flex gap-0.5 text-zest">
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} aria-hidden strokeWidth={1.75} className="size-4 fill-current stroke-zest-500" />
          ))}
        </span>
      ) : (
        <span className="h-4 rounded-sm bg-ink-50" />
      )}
    </span>
  );
}

/** One ready-made survey: choosing it creates a draft from it and opens the builder. */
export function TemplateCard({
  template,
  name,
  meta,
  question,
  kind,
  choices,
}: {
  template: SurveyTemplate;
  name: string;
  meta: string;
  question: string;
  kind: QuestionType;
  choices: string[];
}) {
  const t = useTranslations("surveys.list.templates");
  const te = useTranslations("errors");
  const locale = useLocale() as Locale;
  const [error, setError] = useState<ErrorKey | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-label={t("use", { name })}
        disabled={pending}
        onClick={() => startTransition(async () => setError(await createSurvey(locale, template)))}
        className="group flex flex-col overflow-hidden rounded-card border border-ink-100 bg-white text-start outline-none transition-transform duration-[140ms] ease-[var(--ease-standard)] focus-visible:shadow-focus active:translate-y-px disabled:opacity-70"
      >
        <span aria-hidden className={cn("flex h-32 items-center justify-center p-4", TONE[template])}>
          <Preview kind={kind} question={question} choices={choices} />
        </span>
        <span aria-hidden className="flex items-center gap-2 px-4 pt-3.5 pb-4">
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-semibold group-hover:underline group-hover:underline-offset-4">{name}</span>
            <span className="text-sm text-ink-500">{meta}</span>
          </span>
          {pending && <Loader2 strokeWidth={1.75} className="size-4 animate-spin text-ink-500" />}
        </span>
      </button>
      {error && <FormAlert tone="error">{te(error)}</FormAlert>}
    </div>
  );
}
