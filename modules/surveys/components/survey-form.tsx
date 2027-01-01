"use client";

import { useRef, useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { SatisLogo, SatisMark } from "@/components/brand/satis-mark";
import type { Locale } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";
import type { Messages } from "@/locales";
import {
  normalizeParticipantCode,
  textIn,
  themeOf,
  unansweredRequired,
  type Answers,
  type Question,
  type SurveyDefinition,
  type SurveyStudy,
  type SurveyTheme,
} from "../definition";
import { CouponTicket } from "@/modules/coupons/components/coupon-ticket";
import { discountAmount, type Coupon } from "@/modules/coupons/definition";
import { submitSurveyResponse, type SubmitResult } from "../public-actions";
import { RateProducts } from "@/modules/product-reviews/components/rate-products";
import type { ReviewProduct } from "@/modules/product-reviews/definition";
import { PublishConsent } from "./publish-consent";
import { RatingScale } from "./rating-scale";
import { themeVars } from "../color";
import { SurveyLogoImage } from "./survey-logo";
import { accentStyle, surfaceStyle } from "./survey-theme";

export type SurveyLabels = Messages["publicSurvey"];

/**
 * `context`: details about the customer that came with the link or the in-app widget (plan, version...).
 * `embedded`: shown inside a software company's app by the Satis widget, so it fits its frame.
 */
type Mode =
  | { kind: "live"; code: string; versionId: string; context?: Record<string, string>; embedded?: boolean; whatsappToken?: string }
  | { kind: "preview" };

/**
 * The customer-facing survey (spec §14): mobile-first, one screen, no account.
 * Also used as the live preview in the builder (`mode.kind === "preview"`), where nothing is saved.
 * Text comes in through `labels` so the public page doesn't need the full translation system.
 */
export function SurveyForm({
  definition,
  locale,
  organizationName,
  locationName,
  labels,
  mode,
  otherLanguageHref,
  study,
  initialParticipantCode = "",
  products = [],
}: {
  definition: SurveyDefinition;
  locale: Locale;
  organizationName: string;
  locationName?: string;
  labels: SurveyLabels;
  mode: Mode;
  otherLanguageHref?: string;
  /** Set when this is the pre- or post-survey of a research study. */
  study?: SurveyStudy | null;
  /** A participant code that came in the link (?p=…), so participants don't have to type it. */
  initialParticipantCode?: string;
  /** The Salla order's products, after a WhatsApp request: rated on the thank-you screen. */
  products?: ReviewProduct[];
}) {
  const [answers, setAnswers] = useState<Answers>({});
  const askCode = !!study?.matchParticipants;
  const [participantCode, setParticipantCode] = useState(initialParticipantCode);
  const [codeError, setCodeError] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [error, setError] = useState<Exclude<SubmitResult, { ok: true }>["error"] | null>(null);
  const [done, setDone] = useState(false);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [canPublish, setCanPublish] = useState(false);
  const [pending, startTransition] = useTransition();
  const [submissionId] = useState(() => crypto.randomUUID());
  const honeypot = useRef<HTMLInputElement>(null);
  const questionRefs = useRef<Record<string, HTMLFieldSetElement | null>>({});
  const fallback = definition.defaultLocale;
  const theme = themeOf(definition.theme);
  const surface = surfaceStyle(theme);
  const pageAccent = accentStyle(theme.accent, surface.darkPage);

  const setAnswer = (question: Question, value: Answers[string] | null) => {
    setAnswers((prev) => {
      const next = { ...prev };
      if (value === null) delete next[question.id];
      else next[question.id] = value;
      return next;
    });
    setMissing((prev) => prev.filter((id) => id !== question.id));
  };

  const submit = () => {
    const code = askCode ? normalizeParticipantCode(participantCode) : null;
    if (askCode && !code) {
      setCodeError(true);
      codeRef.current?.focus();
      return;
    }
    const unanswered = unansweredRequired(definition.questions, answers);
    setMissing(unanswered);
    if (unanswered.length > 0) {
      questionRefs.current[unanswered[0]]?.scrollIntoView({ behavior: "smooth", block: "center" });
      questionRefs.current[unanswered[0]]?.querySelector<HTMLElement>("button, textarea")?.focus({ preventScroll: true });
      return;
    }
    // Drop empty comments; keep everything else as answered.
    const cleaned = Object.fromEntries(Object.entries(answers).filter(([, a]) => !("text" in a) || a.text.trim() !== ""));
    if (mode.kind === "preview") {
      setDone(true);
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await submitSurveyResponse({
        code: mode.code,
        versionId: mode.versionId,
        submissionId,
        locale,
        answers: cleaned,
        website: honeypot.current?.value ?? "",
        participantCode: code ?? undefined,
        context: mode.context,
        whatsappToken: mode.whatsappToken,
      });
      if ("ok" in result) {
        setCoupon(result.coupon ?? null);
        setCanPublish(!!result.canPublish);
        setDone(true);
        // Tell the widget around us that the customer has answered, so it can close itself.
        if (mode.embedded) window.parent.postMessage({ source: "satis", type: "done" }, "*");
      }
      else {
        setError(result.error);
        if (result.error === "participant") setCodeError(true);
      }
    });
  };

  const thanksBody = textIn(definition.thankYou, locale, fallback) || labels.thanksBody;
  const embedded = mode.kind === "live" && !!mode.embedded;

  return (
    <div className={cn("flex w-full flex-col font-sans", embedded ? "min-h-full" : "min-h-dvh", surface.page)} style={themeVars(theme)} data-survey-font={theme.font ?? "satis"}>
    <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col gap-4 px-4 pt-6 pb-8">
      {theme.logo && <SurveyLogoImage logo={theme.logo} alt={organizationName} className="pb-1" />}
      {/* Embedded: leave room for the widget's close button in the top corner. */}
      <header className={cn("flex items-start justify-between gap-3", embedded && "pe-12")}>
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-display text-lg font-bold">{organizationName}</span>
          {locationName && !embedded && <span className={cn("truncate text-sm", surface.muted(surface.darkPage))}>{locationName}</span>}
        </div>
        {otherLanguageHref && (
          <a
            href={otherLanguageHref}
            lang={locale === "ar" ? "en" : "ar"}
            className={cn("shrink-0 rounded-control px-2 py-1.5 text-sm font-semibold outline-none hover:underline focus-visible:shadow-focus", pageAccent.link)}
          >
            {labels.otherLanguage}
          </a>
        )}
      </header>

      {done ? (
        <section
          role="status"
          className={cn("flex flex-col items-center gap-4 rounded-card px-6 py-12 text-center text-sand", surface.darkPage ? "border border-ink-700 bg-ink-800" : "bg-ink")}
        >
          <SatisMark tone="sand-zest" className="h-14 animate-in fade-in zoom-in-75 duration-200 ease-[var(--ease-pop)]" />
          <h1 className="text-[28px] leading-tight font-extrabold text-sand">{labels.thanksTitle}</h1>
          <p className="max-w-[300px] text-ink-200">{thanksBody}</p>
          {coupon && (
            <CouponTicket
              coupon={coupon}
              locale={locale}
              fallback={fallback}
              labels={{
                eyebrow: labels.couponEyebrow.replace("{business}", organizationName),
                off: labels.couponOff.replace("{amount}", discountAmount(locale, coupon.discountType, coupon.discountValue)),
                code: labels.couponCode,
                validUntil: labels.couponValidUntil,
                howTo: labels.couponHowTo,
                keep: labels.couponKeep,
                copy: labels.couponCopy,
                copied: labels.couponCopied,
              }}
            />
          )}
          {mode.kind === "live" && mode.whatsappToken && products.length > 0 && (
            <RateProducts
              token={mode.whatsappToken}
              products={products}
              labels={{
                title: labels.productsTitle,
                body: labels.productsBody,
                rateLabel: labels.productsRate,
                comment: labels.productsComment,
                name: labels.productsName,
                publish: labels.productsPublish.replace("{business}", organizationName),
                note: labels.productsNote,
                button: labels.productsButton,
                done: labels.productsDone,
                error: labels.productsError,
              }}
            />
          )}
          {canPublish && mode.kind === "live" && (
            <PublishConsent
              submissionId={submissionId}
              labels={{
                title: labels.publishTitle,
                body: labels.publishBody,
                name: labels.publishName,
                button: labels.publishButton,
                done: labels.publishDone,
                error: labels.publishError,
              }}
            />
          )}
          {mode.kind === "preview" && (
            <>
              <p className="text-xs text-ink-300">{labels.previewThanks}</p>
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setDone(false);
                }}
                className="rounded-control px-3 py-2 text-sm font-semibold text-zest outline-none hover:underline focus-visible:shadow-focus"
              >
                {labels.startOver}
              </button>
            </>
          )}
        </section>
      ) : (
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {/* Honeypot for bots: hidden from people and assistive technology. */}
          <input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

          {askCode && (
            <div className={cn("flex flex-col gap-2 rounded-card border p-5", surface.card(surface.darkPage), codeError && "border-ember-600 ring-1 ring-ember-600")}>
              <label htmlFor="participant-code" className="font-display text-lg font-bold">
                {labels.participantCode}
              </label>
              <p id="participant-code-hint" className={cn("text-sm", surface.muted(surface.darkPage))}>
                {labels.participantCodeHint}
              </p>
              <input
                ref={codeRef}
                id="participant-code"
                dir="ltr"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={40}
                value={participantCode}
                aria-invalid={codeError || undefined}
                aria-describedby={codeError ? "participant-code-hint participant-code-error" : "participant-code-hint"}
                onChange={(e) => {
                  setParticipantCode(e.target.value);
                  setCodeError(false);
                }}
                className={cn(
                  "h-12 w-full rounded-control border px-3 font-mono text-base tracking-wider uppercase outline-none transition-[border-color,box-shadow] duration-[140ms] focus-visible:border-ink focus-visible:shadow-focus",
                  surface.darkPage ? "border-ink-600 bg-white/5 text-sand" : "border-input bg-white",
                )}
              />
              {codeError && (
                <p id="participant-code-error" className={cn("text-sm font-medium", surface.darkPage ? "text-ember-200" : "text-ember-700")}>
                  {labels.participantCodeInvalid}
                </p>
              )}
            </div>
          )}

          {definition.questions.map((question, index) => (
            <QuestionCard
              key={question.id}
              ref={(el) => {
                questionRefs.current[question.id] = el;
              }}
              question={question}
              title={textIn(question.title, locale, fallback)}
              locale={locale}
              fallback={fallback}
              labels={labels}
              hero={index === 0}
              dark={index === 0 ? surface.heroDark : surface.darkPage}
              theme={theme}
              cardClass={surface.card(index === 0 ? surface.heroDark : surface.darkPage)}
              answer={answers[question.id]}
              missing={missing.includes(question.id)}
              onAnswer={(value) => setAnswer(question, value)}
            />
          ))}

          {error && (
            <p role="alert" className="rounded-control bg-ember-50 px-3 py-2.5 text-sm text-ember-700">
              {
                {
                  changed: labels.errorChanged,
                  alreadyAnswered: labels.errorAlreadyAnswered,
                  participant: labels.participantCodeInvalid,
                  rateLimited: labels.errorRateLimited,
                  unavailable: labels.unavailableTitle,
                  generic: labels.errorGeneric,
                }[error]
              }
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className={cn(
              "flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-control text-[15px] font-semibold outline-none transition-colors duration-[140ms] ease-[var(--ease-standard)] focus-visible:shadow-focus active:translate-y-px disabled:opacity-70",
              pageAccent.solid,
            )}
          >
            {pending && <Loader2 aria-hidden strokeWidth={1.75} className="size-4 animate-spin" />}
            {labels.submit}
          </button>
        </form>
      )}

      <footer className={cn("mt-auto flex items-center justify-center gap-1.5 pt-4 text-xs", surface.muted(surface.darkPage))}>
        <span>{labels.poweredBy}</span>
        <SatisLogo size={13} tone={surface.darkPage ? "sand" : "ink"} locale={locale} />
      </footer>
    </div>
    </div>
  );
}

function QuestionCard({
  ref,
  question,
  title,
  locale,
  fallback,
  labels,
  hero,
  dark,
  theme,
  cardClass,
  answer,
  missing,
  onAnswer,
}: {
  ref: React.Ref<HTMLFieldSetElement>;
  question: Question;
  title: string;
  locale: Locale;
  fallback: Locale;
  labels: SurveyLabels;
  hero: boolean;
  dark: boolean;
  theme: SurveyTheme;
  cardClass: string;
  answer: Answers[string] | undefined;
  missing: boolean;
  onAnswer: (value: Answers[string] | null) => void;
}) {
  const number = answer && "number" in answer ? answer.number : null;
  const selected = answer && "options" in answer ? answer.options : [];
  const errorId = `${question.id}-error`;
  const accent = accentStyle(theme.accent, dark);
  const muted = dark ? "text-ink-300" : "text-muted-foreground";

  return (
    <fieldset
      ref={ref}
      aria-describedby={missing ? errorId : undefined}
      className={cn(
        "flex scroll-m-6 flex-col gap-4 rounded-card border p-5",
        cardClass,
        missing && "border-ember-600 ring-1 ring-ember-600",
      )}
    >
      {/* Floated so the legend lays out like a normal heading inside the bordered card. */}
      <legend className="float-start flex w-full flex-col gap-1.5">
        <span className={cn("font-display leading-snug font-bold", hero ? "text-2xl" : "text-lg")}>{title}</span>
        {!question.required && <span className={cn("text-xs", muted)}>{labels.optional}</span>}
      </legend>

      {question.type === "rating" && (
        <div className="flex flex-col gap-3">
          <RatingScale
            value={number ?? 0}
            onChange={(n) => onAnswer({ number: n })}
            ratingStyle={theme.ratingStyle}
            accent={theme.accent}
            dark={dark}
            label={title}
          />
          <div aria-hidden className={cn("flex justify-between text-xs", muted)}>
            <span>{labels.poor}</span>
            <span>{labels.excellent}</span>
          </div>
        </div>
      )}

      {question.type === "nps" && (
        <div className="flex flex-col gap-2.5">
          {/* Scores read left to right (0 → 10) in both languages, as numbers do. */}
          <div role="radiogroup" aria-label={title} dir="ltr" className="grid grid-cols-11 gap-1">
            {Array.from({ length: 11 }, (_, n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={number === n}
                onClick={() => onAnswer({ number: n })}
                className={cn(
                  "flex h-10 cursor-pointer items-center justify-center rounded-sm text-sm font-semibold tabular outline-none transition-colors duration-[140ms] focus-visible:shadow-focus",
                  number === n ? accent.solid : dark ? "bg-white/10 text-sand hover:bg-white/15" : "bg-ink-50 text-ink hover:bg-ink-100",
                )}
              >
                {n}
              </button>
            ))}
          </div>
          <div aria-hidden dir="ltr" className={cn("flex justify-between text-xs", muted)}>
            <span lang={locale}>{labels.notLikely}</span>
            <span lang={locale}>{labels.veryLikely}</span>
          </div>
        </div>
      )}

      {(question.type === "single_choice" || question.type === "multiple_choice") && (
        <div
          role={question.type === "single_choice" ? "radiogroup" : "group"}
          aria-label={title}
          className="flex flex-col gap-2"
        >
          {question.type === "multiple_choice" && (
            <span className={cn("text-xs", muted)}>{labels.chooseAll}</span>
          )}
          {question.options.map((option) => {
            const checked = selected.includes(option.id);
            return (
              <button
                key={option.id}
                type="button"
                role={question.type === "single_choice" ? "radio" : "checkbox"}
                aria-checked={checked}
                onClick={() => {
                  if (question.type === "single_choice") return onAnswer({ options: [option.id] });
                  const next = checked ? selected.filter((id) => id !== option.id) : [...selected, option.id];
                  onAnswer(next.length ? { options: next } : null);
                }}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-control border px-3.5 py-2.5 text-start text-[15px] font-medium outline-none transition-colors duration-[140ms] focus-visible:shadow-focus",
                  checked
                    ? cn(accent.border, accent.soft, dark ? "text-sand" : "text-ink")
                    : dark
                      ? "border-ink-600 text-sand hover:bg-white/5"
                      : "border-input bg-white hover:bg-sand-100",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center border",
                    question.type === "single_choice" ? "rounded-full" : "rounded-xs",
                    checked ? cn(accent.border, accent.solid) : "border-ink-300",
                  )}
                >
                  {checked && <Check strokeWidth={2.5} className="size-3.5" />}
                </span>
                {textIn(option.label, locale, fallback)}
              </button>
            );
          })}
        </div>
      )}

      {question.type === "text" && (
        <textarea
          aria-label={title}
          rows={3}
          maxLength={1000}
          placeholder={labels.commentPlaceholder}
          value={answer && "text" in answer ? answer.text : ""}
          onChange={(e) => onAnswer(e.target.value ? { text: e.target.value } : null)}
          className={cn(
            "w-full resize-y rounded-control border px-3 py-2.5 text-base outline-none transition-[border-color,box-shadow] duration-[140ms] focus-visible:border-ink focus-visible:shadow-focus",
            dark ? "border-ink-600 bg-white/5 text-sand placeholder:text-ink-400" : "border-input bg-white placeholder:text-muted-foreground",
          )}
        />
      )}

      {missing && (
        <p id={errorId} className={cn("text-sm font-medium", dark ? "text-ember-200" : "text-ember-700")}>
          {labels.answerRequired}
        </p>
      )}
    </fieldset>
  );
}
