import { getTranslations } from "next-intl/server";
import { ArrowLeft, ChevronDown, Clock, MessageSquareReply, QrCode, Sparkles, Target, ThumbsDown, ThumbsUp } from "lucide-react";
import { LowRatingArt, CaughtUpArt, InsightArt, NoRatingsArt } from "@/components/brand/moments";
import { StarBlocks } from "@/components/brand/star-blocks";
import { Button } from "@/components/ui/button";
import { formatCount, formatDate, formatNumber, formatPercent } from "@/lib/i18n/format";
import { Link } from "@/lib/i18n/navigation";
import type { Locale } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";
import { WeeklySummary } from "@/modules/ai/components/insights-section";
import { getThemeCounts } from "@/modules/ai/queries";
import type { Theme } from "@/modules/ai/taxonomy";
import { NpsBar } from "./breakdowns";
import { GoalMoment } from "./goal-moment";
import { QuestionResults } from "./question-results";
import { averageRating, npsScore } from "../metrics";
import { dashboardQuery, type DashboardFilters, type Range } from "../period";
import { getAnalytics, getPublishedDefinition, getQuestionStats } from "../queries";
import { getFreshLowRating, getStoreDashboard, getWaitingCustomers } from "../store";

type Props = {
  locale: Locale;
  /** Owners and admins can start the analysis of waiting comments. */
  canAnalyze: boolean;
  organizationId: string;
  goal: number;
  filters: DashboardFilters;
  range: Range;
  /** The greeting, filters and buttons, drawn by the page. */
  head: React.ReactNode;
  filterBar: React.ReactNode;
};

const linkClass =
  "inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-ink underline decoration-zest decoration-2 underline-offset-4 outline-none hover:decoration-ink focus-visible:shadow-focus";
const card = "flex min-w-0 flex-col rounded-card border border-border bg-white p-5 sm:p-6";

/**
 * The dashboard for physical stores, built around three questions a manager asks every day:
 * how are we doing (score against the goal), who needs us now (unhappy customers waiting) and
 * where to look (branches, topics and shifts). Details stay one click away.
 */
export async function StoreDashboard({ locale, canAnalyze, organizationId, goal, filters, range, head, filterBar }: Props) {
  const [t, s, ta, data, waiting, fresh, themes, analytics, definition, questionStats] = await Promise.all([
    getTranslations({ locale, namespace: "dashboard" }),
    getTranslations({ locale, namespace: "dashboard.store" }),
    getTranslations({ locale, namespace: "ai" }),
    getStoreDashboard(organizationId, filters, range),
    getWaitingCustomers(organizationId, filters, range),
    getFreshLowRating(organizationId, filters),
    getThemeCounts(organizationId, filters, range),
    getAnalytics(organizationId, filters, range),
    filters.survey ? getPublishedDefinition(organizationId, filters.survey) : null,
    filters.survey ? getQuestionStats(organizationId, filters.survey, filters, range) : null,
  ]);
  const count = (v: number) => formatCount(locale, v);
  const one = (v: number) => formatNumber(locale, v, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  // Inside Arabic sentences, numbers like "▲ 0.2" stay left-to-right.
  const isolate = (text: string) => `⁦${text}⁩`;
  const now = new Date().getTime();
  const duration = (seconds: number) => {
    const minutes = Math.max(1, Math.round(seconds / 60));
    if (minutes < 60) return s("duration.minutes", { count: count(minutes) });
    const hours = Math.floor(minutes / 60);
    if (hours >= 48) return s("duration.days", { count: count(Math.floor(hours / 24)) });
    const rest = minutes % 60;
    return rest ? s("duration.hoursMinutes", { hours: count(hours), minutes: count(rest) }) : s("duration.hours", { count: count(hours) });
  };
  const since = (iso: string) => duration((now - new Date(iso).getTime()) / 1000);
  const goalText = one(goal);

  const { totals } = analytics;
  const average = averageRating(totals.csatSum, totals.csatCount);

  // ───── Nothing yet: one friendly moment instead of empty charts ─────
  if (totals.responses === 0 && data.branches.every((b) => b.csatCount === 0)) {
    return (
      <div className="flex flex-col gap-4">
        {head}
        {filterBar}
        <section className={cn(card, "items-center gap-6 sm:flex-row sm:justify-between")}>
          <div className="flex max-w-md flex-col items-start gap-3">
            <h2 className="text-2xl font-bold">{s("empty.title")}</h2>
            <p className="text-ink-600">{s("empty.body")}</p>
            <Button asChild>
              <Link href="/surveys">
                <QrCode aria-hidden strokeWidth={1.75} />
                {s("empty.action")}
              </Link>
            </Button>
          </div>
          <NoRatingsArt className="max-w-sm rounded-[16px]" />
        </section>
      </div>
    );
  }

  // ───── Score against the goal ─────
  const previousSum = data.branches.reduce((a, b) => a + b.previousCsatSum, 0);
  const previousCount = data.branches.reduce((a, b) => a + b.previousCsatCount, 0);
  const scoped = filters.location ? data.branches.find((b) => b.id === filters.location) : null;
  const previous = scoped ? averageRating(scoped.previousCsatSum, scoped.previousCsatCount) : averageRating(previousSum, previousCount);
  const change = average !== null && previous !== null ? Math.round((average - previous) * 10) / 10 : null;
  const signed = (v: number) => `${v > 0 ? "▲" : "▼"} ${one(Math.abs(v))}`;
  const weekly = data.weeks.map((w) => averageRating(w.csatSum, w.csatCount));
  const last8 = weekly.slice(-8);
  const weekLabel = (iso: string) => formatDate(locale, `${iso}T12:00:00+03:00`, { day: "numeric", month: "short" });

  // ───── Today against an ordinary day ─────
  const usualByNow = Math.round(data.today.usualByNow / 28);
  const todayScore = averageRating(data.today.csatSum, data.today.csatCount);
  const usualScore = averageRating(data.today.usualCsatSum, data.today.usualCsatCount);
  const todayDiff = todayScore !== null && usualScore !== null ? Math.round((todayScore - usualScore) * 10) / 10 : null;
  const followSeconds = data.followUp.count ? data.followUp.seconds / data.followUp.count : null;
  type Tone = "good" | "bad" | "plain";
  const tiles: { label: string; value: string; note: string; tone: Tone; alert?: boolean }[] = [
    {
      label: s("today.ratings"),
      value: count(data.today.responses),
      note: data.today.responses === 0 && usualByNow === 0 ? s("today.noneYet") : s("today.usual", { count: count(usualByNow) }),
      tone: "plain",
    },
    {
      label: s("today.score"),
      value: todayScore === null ? "–" : one(todayScore),
      note:
        todayScore === null
          ? s("today.noneYet")
          : todayDiff === null || todayDiff === 0
            ? s("today.same")
            : s(todayDiff > 0 ? "today.above" : "today.below", { change: isolate(one(Math.abs(todayDiff))) }),
      tone: todayDiff === null || todayDiff === 0 ? "plain" : todayDiff > 0 ? "good" : "bad",
    },
    {
      label: s("today.waiting"),
      value: count(data.waiting.count),
      note: data.waiting.oldest ? s("today.oldest", { time: since(data.waiting.oldest) }) : s("today.nobody"),
      tone: data.waiting.count > 0 ? "bad" : "good",
      alert: data.waiting.count > 0,
    },
    {
      label: s("today.followUp"),
      value: followSeconds === null ? "–" : duration(followSeconds),
      note: followSeconds === null ? s("today.followUpNone") : followSeconds <= 3600 ? s("today.followUpGood") : s("today.followUpSlow"),
      tone: followSeconds === null ? "plain" : followSeconds <= 3600 ? "good" : "bad",
    },
  ];
  const dot = { good: "bg-mint", bad: "bg-ember", plain: "bg-ink-300" } as const;
  const noteColor = { good: "text-mint-700", bad: "text-ember-700", plain: "text-ink-500" } as const;

  // ───── Branches ─────
  const branches = data.branches
    .map((b) => {
      const avg = averageRating(b.csatSum, b.csatCount);
      const prev = averageRating(b.previousCsatSum, b.previousCsatCount);
      const status: "none" | "above" | "below" | "attention" = avg === null ? "none" : avg >= goal ? "above" : avg >= goal - 0.3 ? "below" : "attention";
      return { ...b, avg, diff: avg !== null && prev !== null ? Math.round((avg - prev) * 10) / 10 : null, status, spark: b.weeks.map(([sum, n]) => averageRating(sum, n)) };
    })
    .sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1) || b.csatCount - a.csatCount);
  const pill = { above: "bg-mint-50 text-mint-700", below: "bg-zest-50 text-ink-800", attention: "bg-ember-50 text-ember-700", none: "bg-ink-50 text-ink-600" } as const;
  const theme = (key: Theme | null) => (key ? ta(`themes.${key}`) : s("branches.noComplaint"));
  const branchHref = (id: string) => `/dashboard${dashboardQuery({ ...filters, location: filters.location === id ? undefined : id })}`;
  const winner = branches.find((b) => b.status === "above" && b.csatCount >= 5);

  // ───── Shifts ─────
  const dowDate = (dow: number, hour = 12) => `2026-03-0${1 + dow}T${String(hour).padStart(2, "0")}:00:00+03:00`; // 1 March 2026 is a Sunday.
  const hourName = (hour: number) => formatDate(locale, dowDate(0, hour % 24), { hour: "numeric" });

  const sectionHead = (title: string, subtitle?: string, side?: React.ReactNode) => (
    <div className="mb-3 flex items-start gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="font-sans text-base font-semibold">{title}</h2>
        {subtitle && <p className="text-xs text-ink-500">{subtitle}</p>}
      </div>
      {side}
    </div>
  );
  const arrow = <ArrowLeft aria-hidden strokeWidth={1.75} className="size-3.5 ltr:rotate-180" />;

  const topicList = (items: [Theme, number][], tone: "ember" | "mint", sentiment: "negative" | "positive", empty: string) => {
    if (items.length === 0) return <p className="text-sm text-ink-500">{empty}</p>;
    const max = Math.max(...items.map(([, n]) => n));
    return (
      <ul className="flex flex-col gap-3">
        {items.slice(0, 3).map(([key, n]) => (
          <li key={key}>
            <Link href={`/inbox?theme=${key}&sentiment=${sentiment}`} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-control outline-none hover:bg-ink-50 focus-visible:shadow-focus">
              <span className="truncate text-sm font-semibold">{ta(`themes.${key}`)}</span>
              <span className="text-xs text-ink-500">{s("why.mentions", { count: count(n) })}</span>
              <span aria-hidden className="col-span-2 h-2 overflow-hidden rounded-full bg-ink-50">
                <span className={cn("block h-full rounded-full", tone === "ember" ? "bg-ember" : "bg-mint")} style={{ width: `${Math.max(6, (n / max) * 100)}%` }} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    );
  };

  const passives = totals.npsCount - totals.promoters - totals.detractors;
  const nps = npsScore(totals);
  const fiveShare = totals.csatCount ? (analytics.csatDistribution.find((d) => d.score === 5)?.count ?? 0) / totals.csatCount : 0;

  return (
    <div className="flex flex-col gap-4">
      {head}
      {filterBar}

      {fresh && (
        <section role="status" className="flex flex-col gap-4 rounded-card border border-ember-200 bg-ember-50 p-4 sm:flex-row sm:items-center sm:p-5">
          <LowRatingArt className="w-full max-w-44 shrink-0 rounded-[14px] sm:w-40" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="font-semibold">{s("alert.title", { score: count(fresh.csat_score ?? 1) })}</p>
            <p className="text-sm text-ink-600">{s("alert.meta", { branch: fresh.location?.name ?? "", time: since(fresh.submitted_at) })}</p>
            {fresh.comment_text && (
              <p dir="auto" className="line-clamp-2 text-start text-sm">
                {fresh.comment_text}
              </p>
            )}
            <p className="text-sm text-ink-600">{s("alert.body")}</p>
          </div>
          <Button asChild className="self-start sm:self-center">
            <Link href={`/inbox/${fresh.id}`}>
              <MessageSquareReply aria-hidden strokeWidth={1.75} className="rtl:-scale-x-100" />
              {s("alert.action")}
            </Link>
          </Button>
        </section>
      )}

      {winner && winner.avg !== null && (
        <GoalMoment
          storageKey={`satis-goal-${winner.id}-${goalText}-${dashboardQuery(filters)}`}
          title={s("goal.title", { branch: winner.name })}
          body={s("goal.body", { score: one(winner.avg), goal: goalText })}
          action={s("goal.action", { branch: winner.name })}
          href={branchHref(winner.id)}
          dismiss={s("goal.dismiss")}
        />
      )}

      {/* ───── How are we doing ───── */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,2fr)]">
        <section aria-label={t("score.eyebrow")} className="relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-card bg-ink p-5 text-white sm:p-6">
          <p className="text-sm font-semibold text-zest">{s("score.eyebrow", { period: t(`filters.periods.${filters.period}`) })}</p>
          <p className="flex items-end gap-2.5">
            <span className="font-display text-7xl leading-[0.9] font-extrabold tracking-tight tabular">{average === null ? "–" : one(average)}</span>
            <span className="pb-2 font-semibold text-ink-300">{t("score.outOf")}</span>
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {average !== null && (
              <span role="img" aria-label={t("score.stars", { score: one(average) })}>
                <StarBlocks score={average} onInk />
              </span>
            )}
            <span className="text-sm text-ink-300">{totals.csatCount ? t("score.basis", { count: count(totals.csatCount) }) : t("score.noRatings")}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {change !== null && change !== 0 && (
              <span className={cn("rounded-sm px-2 py-0.5 text-xs font-semibold text-ink", change > 0 ? "bg-mint" : "bg-ember")}>
                {s("score.delta", { change: isolate(signed(change)) })}
              </span>
            )}
            <Link href="/settings" className="inline-flex items-center gap-1.5 rounded-sm bg-ink-700 px-2 py-0.5 text-xs font-semibold outline-none hover:bg-ink-600 focus-visible:shadow-focus" aria-label={`${s("score.goal", { goal: goalText })} · ${s("score.setGoal")}`}>
              <Target aria-hidden strokeWidth={1.75} className="size-3.5" />
              {s("score.goal", { goal: goalText })}
              <span aria-hidden className="text-ink-300">
                {average === null ? "" : average >= goal ? s("score.goalMet") : s("score.goalGap", { gap: one(Math.max(0.1, goal - average)) })}
              </span>
            </Link>
          </div>
          <div className="mt-auto flex flex-col gap-1.5 pt-2">
            <span className="text-xs text-ink-300">{s("score.weeks")}</span>
            <WeekBars values={last8} goal={goal} label={s("score.weeksLabel", { first: weekLabel(data.weeks[4].start), last: weekLabel(data.weeks[11].start) })} />
          </div>
        </section>

        <section className="flex min-w-0 flex-col gap-2.5">
          <h2 className="font-sans text-base font-semibold">{s("today.title")}</h2>
          <div className="grid flex-1 grid-cols-2 gap-3 sm:gap-4">
            {tiles.map((tile) => (
              <div key={tile.label} className={cn("flex min-w-0 flex-col gap-1.5 rounded-card border p-4 sm:p-5", tile.alert ? "border-ember-200 bg-ember-50" : "border-border bg-white")}>
                <span className={cn("text-sm font-semibold", tile.alert ? "text-ember-700" : "text-ink-600")}>{tile.label}</span>
                <span className="font-display text-3xl leading-none font-extrabold tracking-tight tabular sm:text-4xl">{tile.value}</span>
                <span className={cn("mt-auto flex items-start gap-1.5 text-xs font-semibold", noteColor[tile.tone])}>
                  <i aria-hidden className={cn("mt-1 size-2 shrink-0 rounded-full", dot[tile.tone])} />
                  {tile.note}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ───── Who needs us now, and why ───── */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className={card}>
          {sectionHead(
            s("winback.title"),
            s("winback.subtitle"),
            data.waiting.count > 0 ? <span className="rounded-sm bg-ember-50 px-2 py-0.5 text-xs font-semibold text-ember-700 tabular">{count(data.waiting.count)}</span> : undefined,
          )}
          {waiting.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-2 text-center">
              <CaughtUpArt className="max-w-xs rounded-[16px]" />
              <p className="font-semibold">{s("winback.doneTitle")}</p>
              <p className="max-w-sm text-sm text-ink-600">{s("winback.doneBody")}</p>
              <Link href="/inbox?status=resolved" className={linkClass}>
                {s("winback.doneLink")}
                {arrow}
              </Link>
            </div>
          ) : (
            <>
              <ul className="flex flex-col">
                {waiting.map((r) => (
                  <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-t border-border py-3.5">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
                      {r.csat_score !== null && (
                        <span role="img" aria-label={t("score.stars", { score: count(r.csat_score) })}>
                          <StarBlocks score={r.csat_score} size="sm" />
                        </span>
                      )}
                      {r.location?.name && <span>{r.location.name}</span>}
                      <span className="inline-flex items-center gap-1 font-semibold text-ember-700">
                        <Clock aria-hidden strokeWidth={1.75} className="size-3.5" />
                        {s("winback.waited", { time: since(r.submitted_at) })}
                      </span>
                    </span>
                    <Button asChild size="sm" className="row-span-2">
                      <Link href={`/inbox/${r.id}`}>
                        <MessageSquareReply aria-hidden strokeWidth={1.75} className="rtl:-scale-x-100" />
                        {s("winback.action")}
                      </Link>
                    </Button>
                    <span dir="auto" className={cn("line-clamp-2 text-start", r.comment_text ? "font-medium" : "text-sm text-ink-500")}>
                      {r.comment_text ?? s("winback.noComment")}
                    </span>
                  </li>
                ))}
              </ul>
              {data.waiting.count > waiting.length && (
                <div className="border-t border-border pt-3.5">
                  <Link href="/inbox?status=new&sentiment=negative" className={linkClass}>
                    {s("winback.all", { count: count(data.waiting.count) })}
                    {arrow}
                  </Link>
                </div>
              )}
            </>
          )}
        </section>

        <section className={card}>
          {sectionHead(
            s("why.title"),
            themes.analysed > 0 ? s("why.subtitle", { count: count(themes.analysed) }) : undefined,
            <span className="inline-flex items-center gap-1 rounded-sm bg-zest-50 px-2 py-0.5 text-xs font-semibold text-ink-800">
              <Sparkles aria-hidden strokeWidth={1.75} className="size-3.5" />
              {ta("label")}
            </span>,
          )}
          {themes.analysed === 0 ? (
            <div className="flex flex-col items-center gap-3 py-2 text-center">
              <InsightArt className="max-w-xs rounded-[16px]" />
              <p className="font-semibold">{s("why.emptyTitle")}</p>
              <p className="max-w-sm text-sm text-ink-600">{s("why.emptyBody")}</p>
            </div>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="flex flex-col gap-3">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ember-700">
                    <ThumbsDown aria-hidden strokeWidth={1.75} className="size-4" />
                    {s("why.complaints")}
                  </h3>
                  {topicList(themes.complaints, "ember", "negative", s("why.noComplaints"))}
                </div>
                <div className="flex flex-col gap-3">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-mint-700">
                    <ThumbsUp aria-hidden strokeWidth={1.75} className="size-4" />
                    {s("why.praise")}
                  </h3>
                  {topicList(themes.praise, "mint", "positive", s("why.noPraise"))}
                </div>
              </div>
              <div className="mt-4 border-t border-border pt-3.5">
                <Link href="/inbox?comments=1" className={linkClass}>
                  {s("why.read")}
                  {arrow}
                </Link>
              </div>
            </>
          )}
          <div className="mt-4">
            <WeeklySummary locale={locale} organizationId={organizationId} canAnalyze={canAnalyze} />
          </div>
        </section>
      </div>

      {/* ───── Branches ───── */}
      {branches.length > 0 && (
        <section className={card}>
          {sectionHead(
            s("branches.title"),
            s("branches.subtitle"),
            filters.location ? (
              <Link href={`/dashboard${dashboardQuery({ ...filters, location: undefined })}`} className={linkClass}>
                {s("branches.showAll")}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-sm bg-zest-50 px-2 py-0.5 text-xs font-semibold text-ink-800">
                <Target aria-hidden strokeWidth={1.75} className="size-3.5" />
                {s("score.goal", { goal: goalText })}
              </span>
            ),
          )}
          {/* Computer: a table. Phone: one row per branch. */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="text-xs text-ink-500">
                  {(["branch", "score", "weeks", "ratings", "waiting", "followUp", "complaint"] as const).map((c) => (
                    <th key={c} scope="col" className="px-3 pb-2.5 text-start font-semibold">
                      {s(`branches.cols.${c}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {branches.map((b, i) => (
                  <tr key={b.id} className={cn("border-t border-border", filters.location === b.id && "bg-zest-50")}>
                    <td className="px-3 py-3.5">
                      <Link href={branchHref(b.id)} className="flex items-center gap-3 rounded-control outline-none focus-visible:shadow-focus" aria-current={filters.location === b.id ? "true" : undefined}>
                        <span aria-hidden className="font-display text-base font-extrabold text-ink-400 tabular">
                          {count(i + 1)}
                        </span>
                        <span className="flex flex-col items-start gap-1">
                          <span className="font-semibold underline decoration-transparent decoration-2 underline-offset-4 hover:decoration-zest">{b.name}</span>
                          <span className={cn("rounded-sm px-2 py-0.5 text-xs font-semibold", pill[b.status])}>{s(`branches.status.${b.status}`)}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3.5">
                      {b.avg === null ? (
                        <span className="text-ink-400">{s("branches.noTime")}</span>
                      ) : (
                        <span className="flex items-center gap-2.5">
                          <span className="font-display text-2xl font-extrabold tracking-tight tabular">{one(b.avg)}</span>
                          <span className="flex flex-col gap-1">
                            <span role="img" aria-label={t("score.stars", { score: one(b.avg) })}>
                              <StarBlocks score={b.avg} size="sm" className="gap-0.5" />
                            </span>
                            {b.diff !== null && b.diff !== 0 && <span className={cn("text-xs font-semibold", b.diff > 0 ? "text-mint-700" : "text-ember-700")}>{isolate(signed(b.diff))}</span>}
                          </span>
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      <Sparkline values={b.spark} tone={b.status === "attention" ? "ember" : "ink"} label={s("branches.trendLabel", { name: b.name })} />
                    </td>
                    <td className="px-3 py-3.5 font-display text-lg font-extrabold tabular">{count(b.csatCount)}</td>
                    <td className="px-3 py-3.5">
                      <span className={cn("rounded-sm px-2 py-0.5 text-sm font-semibold tabular", b.waiting > 0 ? "bg-ember-50 text-ember-700" : "bg-ink-50 text-ink-600")}>{count(b.waiting)}</span>
                    </td>
                    <td className={cn("px-3 py-3.5 font-semibold", b.followUpCount && b.followUpSeconds / b.followUpCount > 3600 && "text-ember-700")}>
                      {b.followUpCount ? duration(b.followUpSeconds / b.followUpCount) : s("branches.noTime")}
                    </td>
                    <td className="px-3 py-3.5">{theme(b.topComplaint)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="flex flex-col md:hidden">
            {branches.map((b) => (
              <li key={b.id}>
                <Link href={branchHref(b.id)} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-control border-t border-border px-1 py-3 outline-none focus-visible:shadow-focus", filters.location === b.id && "bg-zest-50")}>
                  <span className="truncate font-semibold">{b.name}</span>
                  <span className="font-display text-2xl font-extrabold tracking-tight tabular">{b.avg === null ? "–" : one(b.avg)}</span>
                  <span className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
                    <span className={cn("rounded-sm px-2 py-0.5 font-semibold", pill[b.status])}>{s(`branches.status.${b.status}`)}</span>
                    {b.waiting > 0 && <span className="font-semibold text-ember-700">{s("branches.waitingCount", { count: count(b.waiting) })}</span>}
                    <span>{s("branches.ratings", { count: count(b.csatCount) })}</span>
                  </span>
                  <Sparkline values={b.spark} tone={b.status === "attention" ? "ember" : "ink"} label={s("branches.trendLabel", { name: b.name })} small />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ───── Over time, and when ───── */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className={card}>
          {sectionHead(s("trend.title"), s("trend.subtitle"))}
          <WeeklyTrend
            weeks={data.weeks.map((w) => ({ label: weekLabel(w.start), score: averageRating(w.csatSum, w.csatCount), responses: w.responses }))}
            goal={goal}
            format={one}
            summary={s("trend.summary", { first: weekLabel(data.weeks[0].start), last: weekLabel(data.weeks[11].start), goal: goalText })}
            legend={{ score: s("trend.score"), ratings: s("trend.ratings"), goal: s("trend.goal") }}
            locale={locale}
          />
        </section>
        <section className={card}>
          {sectionHead(s("shifts.title"), s("shifts.subtitle"))}
          {data.shifts.length === 0 ? (
            <p className="text-sm text-ink-500">{s("shifts.empty")}</p>
          ) : (
            <>
              <ul className="flex flex-col">
                {data.shifts.map((sh, i) => (
                  <li key={`${sh.locationId}-${sh.dow}-${sh.startHour}`} className="flex gap-3.5 border-t border-border py-3.5">
                    <span aria-hidden className={cn("flex size-10 shrink-0 items-center justify-center rounded-control font-display text-base font-extrabold text-ink tabular", i === 0 ? "bg-ember" : "bg-zest")}>
                      {count(sh.negative)}
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-semibold">
                        {s("shifts.when", { day: formatDate(locale, dowDate(sh.dow), { weekday: "long" }), from: hourName(sh.startHour), to: hourName(sh.startHour + 3) })}
                      </span>
                      <span className="text-xs text-ink-500">
                        {sh.topComplaint
                          ? s("shifts.metaTopic", { count: count(sh.negative), branch: sh.locationName, topic: ta(`themes.${sh.topComplaint}`) })
                          : s("shifts.meta", { count: count(sh.negative), branch: sh.locationName })}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="border-t border-border pt-3.5">
                <Link href="/inbox?sentiment=negative" className={linkClass}>
                  {s("shifts.read")}
                  {arrow}
                </Link>
              </div>
            </>
          )}
        </section>
      </div>

      {/* ───── Details, one click away ───── */}
      <section className="flex flex-col gap-2.5">
        <h2 className="font-sans text-base font-semibold">{s("more.title")}</h2>
        <div className="grid items-start gap-3 sm:gap-4 lg:grid-cols-3">
          <Details title={s("more.nps")} value={nps === null ? t("kpi.noData") : formatNumber(locale, nps, { signDisplay: "exceptZero" })} note={s("more.npsPreview", { promoters: count(totals.promoters), detractors: count(totals.detractors) })}>
            {totals.npsCount === 0 ? (
              <p className="text-sm text-ink-500">{t("charts.noNps")}</p>
            ) : (
              <NpsBar
                label={t("charts.npsBreakdown")}
                segments={(
                  [
                    ["detractors", totals.detractors],
                    ["passives", passives],
                    ["promoters", totals.promoters],
                  ] as const
                ).map(([key, n]) => ({ key, label: t(`charts.${key}`), share: n / totals.npsCount, value: formatPercent(locale, n / totals.npsCount, 0) }))}
              />
            )}
          </Details>
          <Details title={s("more.rated")} value={average === null ? "–" : one(average)} note={s("more.ratedPreview", { share: isolate(formatPercent(locale, fiveShare, 0)) })}>
            <ul className="flex flex-col gap-2">
              {[...analytics.csatDistribution].reverse().map((d) => {
                const share = totals.csatCount ? d.count / totals.csatCount : 0;
                return (
                  <li key={d.score} className="grid grid-cols-[2.5rem_1fr_3rem] items-center gap-2 text-sm">
                    <span className="font-semibold tabular">{t("score.starsLabel", { score: count(d.score) })}</span>
                    <span aria-hidden className="h-2 overflow-hidden rounded-full bg-ink-50">
                      <span className={cn("block h-full rounded-full", d.score >= 4 ? "bg-zest" : d.score === 3 ? "bg-ink-300" : "bg-ember")} style={{ width: `${share * 100}%` }} />
                    </span>
                    <span className="text-end text-ink-600 tabular">{formatPercent(locale, share, 0)}</span>
                  </li>
                );
              })}
            </ul>
          </Details>
          <Details title={s("more.questions")} value={t("questions.title")} note={filters.survey ? s("more.questionsOpen") : s("more.questionsPreview")} hideValue>
            {definition && questionStats && filters.survey ? (
              <QuestionResults definition={definition} stats={questionStats} surveyId={filters.survey} />
            ) : (
              <p className="text-sm text-ink-500">{t("questions.chooseSurvey")}</p>
            )}
          </Details>
        </div>
      </section>
    </div>
  );
}

function Details({ title, value, note, hideValue = false, children }: { title: string; value: string; note: string; hideValue?: boolean; children: React.ReactNode }) {
  return (
    <details className="group rounded-card border border-border bg-white open:lg:col-span-3">
      <summary className="flex cursor-pointer list-none items-center gap-3.5 rounded-card px-5 py-4 outline-none focus-visible:shadow-focus [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-xs font-semibold text-ink-500">{title}</span>
          {!hideValue && <span className="font-display text-lg font-extrabold tabular">{value}</span>}
          <span className="text-xs text-ink-500">{note}</span>
        </span>
        <ChevronDown aria-hidden strokeWidth={1.75} className="size-5 shrink-0 text-ink-500 transition-transform duration-[140ms] group-open:rotate-180" />
      </summary>
      <div className="border-t border-border px-5 py-4">{children}</div>
    </details>
  );
}

/** Eight weekly scores on the Ink score card. The latest week is Zest; the dashed line is the goal. */
function WeekBars({ values, goal, label }: { values: (number | null)[]; goal: number; label: string }) {
  const w = 320;
  const h = 64;
  const known = values.filter((v): v is number => v !== null);
  // A tight floor, so a 0.2 change between weeks is visible.
  const lo = Math.max(1, Math.min(goal, ...known) - 0.3);
  const hi = Math.min(5, Math.max(goal, ...known) + 0.1);
  const y = (v: number) => h - ((v - lo) / (hi - lo)) * (h - 4);
  const gap = 6;
  const bw = (w - gap * (values.length - 1)) / values.length;
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${w} ${h}`} className="h-16 w-full rtl:-scale-x-100" preserveAspectRatio="none">
      {values.map((v, i) =>
        v === null ? (
          <rect key={i} x={i * (bw + gap)} y={h - 3} width={bw} height={3} rx={1.5} className="fill-ink-700" />
        ) : (
          <rect key={i} x={i * (bw + gap)} y={y(v)} width={bw} height={h - y(v)} rx={4} className={i === values.length - 1 ? "fill-zest" : v >= goal ? "fill-ink-400" : "fill-ink-600"} />
        ),
      )}
      <line x1={0} x2={w} y1={y(goal)} y2={y(goal)} className="stroke-zest" strokeWidth={1.5} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Sparkline({ values, tone, label, small = false }: { values: (number | null)[]; tone: "ink" | "ember"; label: string; small?: boolean }) {
  const w = small ? 80 : 110;
  const h = small ? 24 : 34;
  const known = values.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] !== null);
  if (known.length < 2) return <span className="text-ink-400" aria-hidden />;
  const nums = known.map(([, v]) => v);
  const lo = Math.min(...nums) - 0.1;
  const hi = Math.max(...nums) + 0.1;
  const x = (i: number) => 3 + (i / (values.length - 1)) * (w - 6);
  const y = (v: number) => 3 + (1 - (v - lo) / (hi - lo)) * (h - 6);
  const d = known.map(([i, v], n) => `${n ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const [li, lv] = known[known.length - 1];
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="rtl:-scale-x-100">
      <path d={d} fill="none" className={tone === "ember" ? "stroke-ember-700" : "stroke-ink"} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(li)} cy={y(lv)} r={3} className={tone === "ember" ? "fill-ember-700" : "fill-ink"} />
    </svg>
  );
}

/** Twelve weeks: ratings as quiet bars, the score as a line, the goal dashed. Oldest on the start side. */
function WeeklyTrend({
  weeks,
  goal,
  format,
  summary,
  legend,
  locale,
}: {
  weeks: { label: string; score: number | null; responses: number }[];
  goal: number;
  format: (v: number) => string;
  summary: string;
  legend: { score: string; ratings: string; goal: string };
  locale: Locale;
}) {
  const w = 760;
  const h = 250;
  const pad = { top: 12, bottom: 28, side: 36 };
  const plotW = w - pad.side * 2;
  const plotH = h - pad.top - pad.bottom;
  const rtl = locale === "ar";
  const scores = weeks.map((wk) => wk.score).filter((v): v is number => v !== null);
  const lo = Math.max(1, Math.floor(Math.min(goal, ...scores) - 0.5));
  const hi = 5;
  const maxResponses = Math.max(1, ...weeks.map((wk) => wk.responses));
  const step = plotW / weeks.length;
  // Mirrored by hand (not with CSS) so the text stays readable in Arabic.
  const cx = (i: number) => {
    const x = pad.side + step * i + step / 2;
    return rtl ? w - x : x;
  };
  const y = (v: number) => pad.top + (1 - (v - lo) / (hi - lo)) * plotH;
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const points = weeks.map((wk, i) => [i, wk.score] as const).filter((p): p is readonly [number, number] => p[1] !== null);
  const line = points.map(([i, v], n) => `${n ? "L" : "M"}${cx(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const swatch = "inline-block align-middle me-1.5";
  return (
    <div className="flex flex-col gap-3">
      <svg role="img" aria-label={summary} viewBox={`0 0 ${w} ${h}`} className="h-auto w-full">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.side} x2={w - pad.side} y1={y(v)} y2={y(v)} className="stroke-ink-100" strokeWidth={1} />
            <text x={rtl ? w - 6 : 6} y={y(v) + 4} textAnchor={rtl ? "end" : "start"} className="fill-ink-500 text-[11px] tabular">
              {format(v)}
            </text>
          </g>
        ))}
        {weeks.map((wk, i) => {
          const bh = (wk.responses / maxResponses) * plotH * 0.55;
          return <rect key={i} x={cx(i) - step * 0.3} y={pad.top + plotH - bh} width={step * 0.6} height={bh} rx={4} className="fill-ink-50" />;
        })}
        <line x1={pad.side} x2={w - pad.side} y1={y(goal)} y2={y(goal)} className="stroke-zest-600" strokeWidth={2} strokeDasharray="6 5" />
        {line && <path d={line} fill="none" className="stroke-ink" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />}
        {points.map(([i, v]) => (
          <circle key={i} cx={cx(i)} cy={y(v)} r={i === weeks.length - 1 ? 5 : 3.5} className={v >= goal ? "fill-ink" : "fill-ember-600"} stroke="white" strokeWidth={1.5}>
            <title>{`${weeks[i].label}: ${format(v)}`}</title>
          </circle>
        ))}
        {weeks.map((wk, i) =>
          i % 2 === weeks.length % 2 || i === weeks.length - 1 ? (
            <text key={i} x={cx(i)} y={h - 8} textAnchor="middle" className="fill-ink-500 text-[11px]">
              {wk.label}
            </text>
          ) : null,
        )}
      </svg>
      <p aria-hidden className="flex flex-wrap gap-4 text-xs text-ink-500">
        <span>
          <i className={cn(swatch, "h-[3px] w-4 rounded-sm bg-ink")} />
          {legend.score}
        </span>
        <span>
          <i className={cn(swatch, "size-2.5 rounded-[3px] bg-ink-100")} />
          {legend.ratings}
        </span>
        <span>
          <i className={cn(swatch, "w-4 border-t-2 border-dashed border-zest-600")} />
          {legend.goal}
        </span>
      </p>
    </div>
  );
}
