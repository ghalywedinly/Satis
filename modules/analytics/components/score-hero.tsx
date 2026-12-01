import { ArrowLeft } from "lucide-react";
import { SatisMark } from "@/components/brand/satis-mark";
import { StarBlocks } from "@/components/brand/star-blocks";
import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import { smoothSeries } from "../smooth";

type Distribution = { stars: string; share: number; value: string; tone: "zest" | "grey" | "ember" };

/**
 * The Satis Score hero: Ink with the slanted shade. The average rating out of 5 in big numerals
 * with star blocks, the change against the previous period, a smoothed line of the period, and
 * how ratings split across 1–5. All text arrives translated.
 */
export function ScoreHero({
  score,
  labels,
  distribution,
  spark,
  trend,
}: {
  score: number | null;
  labels: { eyebrow: string; value: string; outOf: string; stars: string; basis: string; distribution: string; trendCaption: string; linkLabel: string; linkHref: "/surveys" | "/locations" };
  distribution: Distribution[];
  /** Day-by-day average ratings, oldest first; nulls are skipped. */
  spark: (number | null)[];
  trend: { text: string; good: boolean | null } | null;
}) {
  const line = smoothSeries(spark, 16);
  const known = line.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] !== null);
  const lo = Math.min(...known.map((p) => p[1]), 5);
  const hi = Math.max(...known.map((p) => p[1]), 1);
  const n = Math.max(line.length - 1, 1);
  const path = known.map(([i, v], k) => `${k ? "L" : "M"}${((i / n) * 232 + 4).toFixed(1)} ${(50 - ((v - lo) / (hi - lo || 1)) * 44).toFixed(1)}`).join(" ");

  return (
    <section aria-label={labels.eyebrow} className="shade shade-ink grid gap-8 overflow-hidden rounded-card bg-ink p-6 text-white sm:p-7 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3.5">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-zest">
          <span aria-hidden className="inline-flex">
            <SatisMark tone="zest" className="h-4" />
          </span>
          {labels.eyebrow}
        </span>
        <span className="flex items-baseline gap-3">
          <span className="font-display text-8xl leading-[0.95] font-extrabold tracking-tighter tabular">{labels.value}</span>
          <span className="font-display text-xl font-bold text-ink-300">{labels.outOf}</span>
        </span>
        {score !== null && (
          <span role="img" aria-label={labels.stars}>
            <StarBlocks score={score} size="lg" onInk />
          </span>
        )}
        <span className="text-sm text-ink-200">{labels.basis}</span>
        {trend && (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-semibold text-ink",
              trend.good === false ? "bg-ember" : trend.good === null ? "bg-ink-200" : "bg-mint",
            )}
          >
            <span className="font-display font-extrabold">{trend.text}</span>
            {labels.trendCaption}
          </span>
        )}
        {known.length > 1 && (
          <svg aria-hidden viewBox="0 0 240 54" className="mt-auto h-14 w-full max-w-72 rtl:-scale-x-100">
            <path d={path} fill="none" stroke="#FFCF28" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>

      <div className="flex min-w-0 flex-col justify-center gap-3">
        <span className="text-sm font-semibold">{labels.distribution}</span>
        {distribution.map((d) => (
          <div key={d.stars} className="grid grid-cols-[3.5rem_minmax(0,1fr)_2.75rem] items-center gap-2.5 text-sm">
            <span className="whitespace-nowrap text-ink-200 tabular">{d.stars}</span>
            <span className="h-2 overflow-hidden rounded-full bg-ink-800">
              <span className={cn("block h-full rounded-full", d.tone === "zest" ? "bg-zest" : d.tone === "ember" ? "bg-ember" : "bg-ink-400")} style={{ width: `${Math.round(d.share * 100)}%` }} />
            </span>
            <span className="text-end font-display font-bold tabular">{d.value}</span>
          </div>
        ))}
        <Link
          href={labels.linkHref}
          className="mt-2 inline-flex items-center gap-1.5 self-start rounded-sm text-sm font-semibold text-white underline underline-offset-4 outline-none hover:text-zest focus-visible:shadow-focus"
        >
          {labels.linkLabel}
          <ArrowLeft aria-hidden strokeWidth={1.75} className="size-4 ltr:rotate-180" />
        </Link>
      </div>
    </section>
  );
}
