import { ArrowLeft, Check, CircleAlert, Clock, Pencil, PlugZap, QrCode } from "lucide-react";
import { StarBlocks } from "@/components/brand/star-blocks";
import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import type { SurveyStatus } from "@/types/database";
import { smoothSeries } from "@/modules/analytics/smooth";
import { SurveyStatusBadge } from "./survey-status-badge";

export type SurveyCardData = {
  id: string;
  name: string;
  status: SurveyStatus;
  /** "4 questions · Edited 28 Nov", already translated. */
  meta: string;
  languages: { code: string; label: string }[];
  /** Live or paused surveys: the last 30 days. */
  stats: { responses: string; spark: number[]; rating: number | null; ratingLabel: string; qr: string } | null;
  /** Published with edits not yet live. */
  unpublished: boolean;
  /** Drafts: what's done before it can be published. */
  steps: { label: string; done: boolean }[] | null;
  /** Paused: since when, translated. */
  pausedSince: string | null;
  /** "Results for <name>", the results link's accessible name. */
  resultsLabel: string;
};

type Labels = {
  languages: string;
  responses: string;
  rating: string;
  qr: string;
  branches: string;
  edit: string;
  share: string;
  results: string;
  unpublished: string;
  reviewChanges: string;
  draftTitle: string;
  ready: string;
  finish: string;
  pausedNote: string;
  resume: string;
};

const outline =
  "inline-flex h-10 items-center gap-2 rounded-control border border-ink-200 bg-white px-3.5 text-sm font-semibold text-ink outline-none transition-colors duration-[140ms] ease-[var(--ease-standard)] hover:bg-ink-50 focus-visible:shadow-focus active:translate-y-px";
const primary =
  "inline-flex h-10 items-center gap-2 rounded-control bg-ink px-4 text-sm font-semibold text-white outline-none transition-colors duration-[140ms] ease-[var(--ease-standard)] hover:bg-ink-700 focus-visible:shadow-focus active:translate-y-px";

/** A small line of daily responses, oldest first; time runs in the reading direction. */
function Spark({ values }: { values: number[] }) {
  const line = smoothSeries(values, 12).map((v) => v ?? 0);
  if (line.length < 2) return null;
  const lo = Math.min(...line);
  const hi = Math.max(...line);
  const d = line.map((v, i) => `${i ? "L" : "M"}${((i / (line.length - 1)) * 92 + 2).toFixed(1)} ${(29 - ((v - lo) / (hi - lo || 1)) * 26).toFixed(1)}`).join(" ");
  return (
    <svg aria-hidden viewBox="0 0 96 32" className="h-7 w-20 shrink-0 rtl:-scale-x-100">
      <path d={d} fill="none" className="stroke-ink" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Stat({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <dt className="text-xs text-ink-500">{label}</dt>
      <dd className="flex flex-wrap items-center gap-2">
        <span className="font-display text-2xl leading-none font-extrabold tracking-tight tabular">{value}</span>
        {children}
      </dd>
    </div>
  );
}

function ResultsLink({ id, label, name }: { id: string; label: string; name: string }) {
  return (
    <Link
      href={`/dashboard?survey=${id}`}
      aria-label={name}
      className="ms-auto inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-ink underline decoration-zest decoration-2 underline-offset-4 outline-none hover:decoration-ink focus-visible:shadow-focus"
    >
      {label}
      <ArrowLeft aria-hidden strokeWidth={1.75} className="size-4 ltr:rotate-180" />
    </Link>
  );
}

/** One survey on the surveys page: its state, the last 30 days at a glance, and what to do next. */
export function SurveyCard({ survey, labels, inApp = false }: { survey: SurveyCardData; labels: Labels; inApp?: boolean }) {
  const href = `/surveys/${survey.id}` as const;
  const done = survey.steps?.filter((s) => s.done).length ?? 0;
  const total = survey.steps?.length ?? 0;
  return (
    <article className="flex flex-col gap-4 rounded-card border border-ink-100 bg-white p-5 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <SurveyStatusBadge status={survey.status} />
        <span className="sr-only">{labels.languages}</span>
        {survey.languages.map((l) => (
          <span key={l.code} lang={l.code} className="rounded-sm border border-ink-100 px-1.5 text-xs text-ink-500">
            {l.label}
          </span>
        ))}
      </div>

      <div className="flex flex-col gap-1">
        <h3 className="font-sans text-xl font-bold">
          <Link href={href} className="rounded-sm outline-none hover:underline hover:underline-offset-4 focus-visible:shadow-focus">
            {survey.name}
          </Link>
        </h3>
        <p className="text-sm text-ink-500">{survey.meta}</p>
      </div>

      {survey.unpublished && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-tile bg-zest-50 px-3 py-2.5">
          <CircleAlert aria-hidden strokeWidth={1.75} className="size-5 shrink-0 text-zest-700" />
          <p className="min-w-40 flex-1 text-sm text-ink-700">{labels.unpublished}</p>
          <Link href={href} className={cn(primary, "h-9 px-3")}>
            {labels.reviewChanges}
          </Link>
        </div>
      )}

      {survey.pausedSince && (
        <div className="flex items-start gap-3 rounded-tile bg-ink-50 p-4">
          <Clock aria-hidden strokeWidth={1.75} className="mt-0.5 size-5 shrink-0 text-ink-500" />
          <p className="flex flex-col gap-0.5 text-sm">
            <span className="font-semibold">{survey.pausedSince}</span>
            <span className="text-ink-600">{labels.pausedNote}</span>
          </p>
        </div>
      )}

      {survey.stats && (
        <dl className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] gap-4 border-y border-ink-100 py-4">
          <Stat label={labels.responses} value={survey.stats.responses}>
            <Spark values={survey.stats.spark} />
          </Stat>
          <Stat label={labels.rating} value={survey.stats.ratingLabel}>
            {survey.stats.rating !== null && <StarBlocks score={survey.stats.rating} size="sm" className="hidden gap-0.5 sm:flex" />}
          </Stat>
          <Stat label={labels.qr} value={survey.stats.qr}>
            <span className="text-xs text-ink-500">{labels.branches}</span>
          </Stat>
        </dl>
      )}

      {survey.steps && (
        <div className="flex flex-col gap-3 rounded-tile bg-ink-50 p-4">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <span className="flex-1">{done === total ? labels.ready : labels.draftTitle}</span>
            <span dir="ltr" className="font-display font-extrabold tabular">
              {done}/{total}
            </span>
          </div>
          <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-ink-200">
            <span className="block h-full rounded-full bg-mint" style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }} />
          </span>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {survey.steps.map((s) => (
              <li key={s.label} className={cn("flex items-center gap-2.5 text-sm", s.done ? "text-ink-600" : "font-semibold")}>
                {s.done ? (
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-mint text-ink">
                    <Check aria-hidden strokeWidth={2.25} className="size-3.5" />
                  </span>
                ) : (
                  <span aria-hidden className="size-5 shrink-0 rounded-full border-2 border-dashed border-ink-300" />
                )}
                {s.label}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2">
        {survey.status === "draft" ? (
          <>
            <Link href={href} className={primary}>
              {labels.finish}
            </Link>
          </>
        ) : (
          <>
            <Link href={href} className={outline}>
              <Pencil aria-hidden strokeWidth={1.75} className="size-4" />
              {survey.status === "paused" ? labels.resume : labels.edit}
            </Link>
            <Link href={`/surveys/${survey.id}/share`} className={outline}>
              {inApp ? <PlugZap aria-hidden strokeWidth={1.75} className="size-4" /> : <QrCode aria-hidden strokeWidth={1.75} className="size-4" />}
              {labels.share}
            </Link>
            <ResultsLink id={survey.id} label={labels.results} name={survey.resultsLabel} />
          </>
        )}
      </div>
    </article>
  );
}
