import { MessageSquareQuote, Sparkles } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/card";
import { isAIConfigured } from "@/lib/ai/provider";
import { formatCount, formatDate } from "@/lib/i18n/format";
import { Link } from "@/lib/i18n/navigation";
import type { Locale } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";
import type { DashboardFilters, Range } from "@/modules/analytics/period";
import { countPendingComments, getLatestInsight, getThemeCounts } from "../queries";
import { AnalyzeNowButton } from "./analyze-now";

/** Minimum analysed comments for a weekly summary (see modules/ai/jobs.ts). */
const MIN_COMMENTS = 3;

/**
 * The dashboard's AI section: this week's summary (clearly labelled as AI, with the comments it
 * rests on) and how often each theme was praised or complained about in the selected period.
 */
export async function AiInsightsSection({
  locale,
  organizationId,
  filters,
  range,
  canAnalyze,
  aside,
}: {
  locale: Locale;
  organizationId: string;
  filters: DashboardFilters;
  range: Range;
  canAnalyze: boolean;
  /** Shown beside the card on wide screens (when customers get upset). */
  aside?: React.ReactNode;
}) {
  const [t, tThemes, themes] = await Promise.all([
    getTranslations({ locale, namespace: "ai" }),
    getTranslations({ locale, namespace: "ai.themes" }),
    getThemeCounts(organizationId, filters, range),
  ]);
  const share = (count: number) => formatCount(locale, count);
  // Praise and complaints share one scale, so their bars compare honestly.
  const scale = Math.max(...themes.praise.map(([, n]) => n), ...themes.complaints.map(([, n]) => n), 1);
  const themeBars = (rows: [string, number][]) => rows.slice(0, 5).map(([theme, n]) => ({ key: theme, label: tThemes(theme as never), share: n / scale, value: share(n) }));

  return (
    <section className={cn("grid gap-4", aside && "lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start")}>
      <Card className="gap-5 px-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-sans text-base font-semibold">{t("insights.themesTitle")}</h2>
            {themes.analysed > 0 && <p className="text-xs text-ink-500">{t("insights.basedOn", { count: share(themes.analysed) })}</p>}
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-50 px-2.5 py-1 text-xs font-semibold text-ink-700">
            <Sparkles aria-hidden strokeWidth={1.75} className="size-3.5" />
            {t("label")}
          </span>
        </div>

        {themes.analysed === 0 ? (
          <p className="text-sm text-muted-foreground">{t("insights.noAnalysed")}</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            <ThemeColumn title={t("insights.praise")} tone="mint" rows={themeBars(themes.praise)} />
            <ThemeColumn title={t("insights.complaints")} tone="ember" rows={themeBars(themes.complaints)} />
          </div>
        )}

        <WeeklySummary locale={locale} organizationId={organizationId} canAnalyze={canAnalyze} />
      </Card>
      {aside}
    </section>
  );
}

/**
 * This week's summary, clearly labelled as AI, with the comments it rests on, and a button to
 * analyse waiting comments now. Used on both dashboards.
 */
export async function WeeklySummary({ locale, organizationId, canAnalyze }: { locale: Locale; organizationId: string; canAnalyze: boolean }) {
  const [t, insight, pending] = await Promise.all([getTranslations({ locale, namespace: "ai" }), getLatestInsight(organizationId), countPendingComments(organizationId)]);
  const configured = isAIConfigured();
  const text = insight?.interpretation[locale];
  const share = (count: number) => formatCount(locale, count);
  return (
    <div className="flex flex-col gap-3 rounded-tile bg-ink-50 p-4">
      <h3 className="font-sans text-sm font-semibold">{t("insights.title")}</h3>
      {insight && text ? (
        <>
          <p className="text-xs text-muted-foreground">
            {t("insights.period", { from: formatDate(locale, insight.period_start, { day: "numeric", month: "short" }), to: formatDate(locale, new Date(new Date(insight.period_end).getTime() - 1), { day: "numeric", month: "short" }) })}
            {" · "}
            {t("insights.basedOn", { count: share(insight.observed.comments) })}
          </p>
          <p className="font-display text-lg leading-snug font-extrabold">{text.headline}</p>
          <p className="text-sm leading-relaxed text-ink-700">{text.summary}</p>
          {text.actions.length > 0 && (
            <div className="flex flex-col gap-2">
              <h4 className="font-sans text-sm font-semibold">{t("insights.actions")}</h4>
              <ul className="flex flex-col gap-1.5">
                {text.actions.map((action) => (
                  <li key={action} className="flex gap-2 text-sm">
                    <span aria-hidden className="slice-sm mt-1.5 h-2 w-3 shrink-0 bg-zest" />
                    {action}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {insight.evidence.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-ink-100 pt-3">
              <h4 className="font-sans text-sm font-semibold">{t("insights.evidence")}</h4>
              <ul className="flex flex-col gap-2">
                {insight.evidence.map((e) => (
                  <li key={e.id}>
                    <Link
                      href={`/inbox/${e.id}`}
                      className="flex gap-2 rounded-[12px] bg-white px-3 py-2 text-sm outline-none hover:bg-ink-100 focus-visible:shadow-focus"
                      aria-label={`${t("insights.openComment")}: ${e.comment_text ?? ""}`}
                    >
                      <MessageSquareQuote aria-hidden strokeWidth={1.75} className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <span dir="auto" className="line-clamp-2 text-start">
                        {e.comment_text}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-xs text-muted-foreground">{t("disclaimer")}</p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{configured ? t("insights.empty", { min: formatCount(locale, MIN_COMMENTS) }) : t("insights.notConfigured")}</p>
      )}
      {configured && canAnalyze && pending > 0 && (
        <div className="flex flex-col gap-2 border-t border-ink-100 pt-3">
          <p className="text-sm text-muted-foreground">{t("insights.pending", { count: share(pending) })}</p>
          <AnalyzeNowButton />
        </div>
      )}
    </div>
  );
}

/** One side of the themes: a coloured square, a title and up to five bars in that colour. */
function ThemeColumn({ title, tone, rows }: { title: string; tone: "mint" | "ember"; rows: { key: string; label: string; share: number; value: string }[] }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 font-sans text-sm font-semibold">
        <span aria-hidden className={cn("size-2.5 rounded-[3px]", tone === "mint" ? "bg-mint" : "bg-ember")} />
        {title}
      </h3>
      {rows.length > 0 && (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.key} className="grid grid-cols-[minmax(4rem,7.5rem)_minmax(0,1fr)_auto] items-center gap-2.5 text-sm">
              <span className="truncate">{row.label}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-ink-50">
                <span className={cn("block h-full rounded-full", tone === "mint" ? "bg-mint" : "bg-ember")} style={{ width: `${Math.max(row.share * 100, row.share > 0 ? 3 : 0)}%` }} />
              </span>
              <span className="font-display font-bold tabular">{row.value}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
