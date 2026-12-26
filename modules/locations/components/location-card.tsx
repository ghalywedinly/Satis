import { ArrowLeft, ChartLine, MapPin, QrCode } from "lucide-react";
import { StarBlocks } from "@/components/brand/star-blocks";
import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import { LocationActions } from "./location-actions";
import type { LocationValues } from "./location-dialog";

export type LocationTone = "good" | "ok" | "low" | "none";

export type LocationCardData = {
  location: LocationValues;
  /** Position by rating among rated locations, already formatted; null when it has no ratings. */
  rank: string | null;
  rankLabel: string | null;
  tone: LocationTone;
  statusLabel: string;
  place: string | null;
  score: number | null;
  scoreLabel: string;
  /** "412 responses" and the change against the previous 30 days. */
  responses: string;
  change: { text: string; good: boolean } | null;
  /** Ratings 1 to 5, as counts. */
  distribution: number[];
  latest: { text: string; stars: number | null; meta: string } | null;
  qrCount: string;
  qrLabel: string;
  qrHref: "/surveys" | `/surveys/${string}/share`;
  commentsLabel: string;
};

type Labels = { score: string; scale: string; noRatings: string; noComment: string; results: string; qr: string; comments: string };

const tile: Record<LocationTone, string> = { good: "bg-mint text-ink", ok: "bg-zest text-ink", low: "bg-ember text-ink", none: "bg-ink-50 text-ink-500" };
const chip: Record<LocationTone, string> = { good: "bg-mint-50 text-mint-700", ok: "bg-zest-50 text-ink-800", low: "bg-ember-50 text-ember-700", none: "bg-ink-50 text-ink-600" };
const segment = ["bg-ember", "bg-ember", "bg-ink-200", "bg-zest", "bg-zest"];

const outline =
  "inline-flex h-10 items-center gap-2 rounded-control border border-ink-200 bg-white px-3.5 text-sm font-semibold text-ink outline-none transition-colors duration-[140ms] ease-[var(--ease-standard)] hover:bg-ink-50 focus-visible:shadow-focus active:translate-y-px";

/** One location: its rank and status, Satis Score for the last 30 days, how ratings split, and its latest comment. */
export function LocationCard({ data, labels, canManage }: { data: LocationCardData; labels: Labels; canManage: boolean }) {
  const { location } = data;
  const total = data.distribution.reduce((a, b) => a + b, 0);
  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-card border border-ink-100 bg-white p-5 sm:px-6">
      <div className="flex items-start gap-3.5">
        <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-tile font-display text-xl font-extrabold tabular", tile[data.tone])}>
          {data.rank !== null ? (
            <>
              <span aria-hidden>{data.rank}</span>
              <span className="sr-only">{data.rankLabel}</span>
            </>
          ) : (
            <MapPin aria-hidden strokeWidth={1.75} className="size-5" />
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="truncate font-sans text-xl font-bold">{location.name}</h3>
          {data.place && (
            <p className="flex items-center gap-1.5 text-sm text-ink-500">
              <MapPin aria-hidden strokeWidth={1.75} className="size-3.5 shrink-0" />
              <span className="truncate">{data.place}</span>
            </p>
          )}
        </div>
        <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", chip[data.tone])}>{data.statusLabel}</span>
        {canManage && <LocationActions location={location} />}
      </div>

      <div className="flex flex-wrap items-end gap-x-5 gap-y-3 border-y border-ink-100 py-4">
        <div className="flex flex-col gap-2">
          <span className="text-xs text-ink-500">{labels.score}</span>
          {data.score === null ? (
            <span className="text-sm text-ink-600">{labels.noRatings}</span>
          ) : (
            <span className="flex items-center gap-3">
              <span className="font-display text-5xl leading-[0.95] font-extrabold tracking-tighter tabular">{data.scoreLabel}</span>
              <StarBlocks score={data.score} size="sm" />
            </span>
          )}
        </div>
        <div className="flex min-w-40 flex-1 flex-col gap-2">
          <span className="flex flex-wrap justify-between gap-x-3 text-xs text-ink-500">
            <span>
              {data.responses}
              {data.change && (
                <>
                  {" · "}
                  <span className={cn("font-semibold", data.change.good ? "text-mint-700" : "text-ember-700")}>{data.change.text}</span>
                </>
              )}
            </span>
            {total > 0 && <span>{labels.scale}</span>}
          </span>
          {total > 0 && (
            <span aria-hidden className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
              {data.distribution.map((n, i) => (n > 0 ? <span key={i} className={segment[i]} style={{ flexGrow: n }} /> : null))}
            </span>
          )}
        </div>
      </div>

      {data.latest ? (
        <figure className="flex flex-col gap-1.5">
          <figcaption className="flex items-center gap-2 text-xs text-ink-500">
            {data.latest.stars !== null && <StarBlocks score={data.latest.stars} size="sm" className="gap-0.5 [&>span]:size-4 [&_svg]:size-2" />}
            {data.latest.meta}
          </figcaption>
          <blockquote dir="auto" className="line-clamp-2 text-start leading-relaxed">
            {data.latest.text}
          </blockquote>
        </figure>
      ) : (
        <p className="text-sm text-ink-500">{labels.noComment}</p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Link href={`/dashboard?location=${location.id}`} className={outline}>
          <ChartLine aria-hidden strokeWidth={1.75} className="size-4" />
          {labels.results}
        </Link>
        <Link href={data.qrHref} aria-label={data.qrLabel} className={outline}>
          <QrCode aria-hidden strokeWidth={1.75} className="size-4" />
          {labels.qr}
          <span aria-hidden className="rounded-full bg-ink-50 px-1.5 text-xs tabular">
            {data.qrCount}
          </span>
        </Link>
        <Link
          href={`/inbox?location=${location.id}`}
          aria-label={data.commentsLabel}
          className="ms-auto inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-ink underline decoration-zest decoration-2 underline-offset-4 outline-none hover:decoration-ink focus-visible:shadow-focus"
        >
          {labels.comments}
          <ArrowLeft aria-hidden strokeWidth={1.75} className="size-4 ltr:rotate-180" />
        </Link>
      </div>
    </article>
  );
}
