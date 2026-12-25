import { ArrowRight, Check, MessageSquareQuote, MousePointerClick } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatCount, formatDate } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import { StoryTimeline, score, status } from "./industry-parts";
import { SoftwareDemo } from "./software-demo";

/** An example improvement story for a software team: eight weeks from first answers to a better setup score. */
export function SoftwareStory() {
  const t = useTranslations("products.softwarePage.story");
  const locale = useLocale();
  const rows = [
    { label: t("ease"), v: 4.5 },
    { label: t("support"), v: 4.2 },
    { label: t("setup"), v: 3.4 },
  ];
  const visuals = [
    <div key="answers" className="flex items-center gap-4 rounded-card border border-ink-100 bg-white p-5">
      <span className="flex size-12 items-center justify-center rounded-tile bg-ultramarine text-white">
        <MousePointerClick strokeWidth={1.75} className="size-6" />
      </span>
      <div className="flex flex-col">
        <span className="font-display text-2xl font-extrabold tabular-nums">{formatCount(locale, 286)}</span>
        <span className="text-sm text-ink-500">{t("responses")}</span>
      </div>
    </div>,
    <div key="scores" className="flex flex-col gap-4 rounded-card border border-ink-100 bg-white p-5">
      <span className="flex items-baseline gap-2">
        <span className="text-sm font-semibold text-ink-500">{t("nps")}</span>
        <span className="font-display text-2xl font-extrabold tabular-nums">{formatCount(locale, 31)}</span>
      </span>
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.label} className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_auto] items-center gap-3">
            <span className="truncate text-sm font-semibold">{r.label}</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-ink-50">
              <span className={cn("block h-full rounded-full", status(r.v))} style={{ width: `${(r.v / 5) * 100}%` }} />
            </span>
            <span className="font-display font-extrabold tabular-nums">{score(locale, r.v)}</span>
          </li>
        ))}
      </ul>
    </div>,
    <figure key="quote" className="flex flex-col gap-3 rounded-card border border-ink-100 bg-white p-5">
      <span className="flex items-center gap-2 text-ink-500">
        <MessageSquareQuote strokeWidth={1.75} className="size-5" />
        <span className="rounded-full bg-ember-50 px-2.5 py-0.5 text-xs font-semibold text-ink">{t("quoteTag")}</span>
      </span>
      <blockquote className="leading-relaxed font-semibold">{t("quote")}</blockquote>
    </figure>,
    <ul key="ship" className="flex flex-col gap-3 rounded-card border border-ink-100 bg-white p-5">
      {[t("shipped"), t("study")].map((line) => (
        <li key={line} className="flex items-center gap-3 font-semibold">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-mint text-ink">
            <Check strokeWidth={2.25} className="size-4" />
          </span>
          {line}
        </li>
      ))}
    </ul>,
    <div key="result" className="grid grid-cols-2 gap-3 rounded-card bg-ink p-5 text-white">
      {[
        { label: t("setup"), from: score(locale, 3.4), to: score(locale, 4.3) },
        { label: t("nps"), from: formatCount(locale, 31), to: formatCount(locale, 44) },
      ].map((r) => (
        <div key={r.label} className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ink-300">{r.label}</span>
          <span className="flex items-center gap-2 font-display text-2xl font-extrabold tabular-nums">
            <span className="text-ink-400">{r.from}</span>
            <ArrowRight aria-hidden strokeWidth={2} className="size-4 text-ink-400 rtl:-scale-x-100" />
            <span className="text-mint">{r.to}</span>
          </span>
        </div>
      ))}
    </div>,
  ];
  return <StoryTimeline namespace="products.softwarePage.story" visuals={visuals} />;
}

const NPS = [28, 31, 30, 33, 41, 44];
const TOUCHPOINTS = [4.5, 4.1, 3.4];
const TOPICS = [
  { count: 61, tone: "bg-mint" },
  { count: 46, tone: "bg-ember" },
  { count: 18, tone: "bg-zest" },
];

/** What a software team sees each month: NPS trend, satisfaction by touchpoint and topics, with example data. */
export function SoftwareDashboard() {
  const t = useTranslations("products.softwarePage.dashboard");
  const locale = useLocale();
  return (
    <section className="px-4 pt-24 sm:px-6 sm:pt-32">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-10 rounded-[32px] bg-ink-50 px-6 py-14 sm:rounded-[40px] sm:px-14 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex max-w-[640px] flex-col gap-3">
            <span className="eyebrow text-ink-500">{t("eyebrow")}</span>
            <h2 className="text-[clamp(28px,3.6vw,40px)] leading-snug font-bold">{t("title")}</h2>
            <p className="text-lg leading-[1.85] text-ink-500">{t("body")}</p>
          </div>
          <span className="rounded-full border border-ink-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-ink-500">{t("example")}</span>
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-5 rounded-card border border-ink-100 bg-white p-7">
            <h3 className="font-sans text-lg font-bold">{t("npsTitle")}</h3>
            <div aria-hidden className="flex h-44 items-end gap-3 sm:gap-5">
              {NPS.map((v, i) => (
                <span key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="font-display text-sm font-extrabold tabular-nums">{formatCount(locale, v)}</span>
                  <span className={cn("w-full rounded-t-[8px]", i >= 4 ? "bg-mint" : "bg-ultramarine/25")} style={{ height: `${(v / 50) * 100}%` }} />
                  <span className="text-xs font-semibold text-ink-500">{formatDate(locale, new Date(Date.UTC(2026, 6 + i, 15)), { month: "short" })}</span>
                </span>
              ))}
            </div>
            <p className="rounded-tile bg-mint/10 px-4 py-3 text-sm leading-relaxed font-semibold text-ink">{t("npsNote")}</p>
          </div>
          <div className="flex flex-col gap-5 rounded-card border border-ink-100 bg-white p-7">
            <h3 className="font-sans text-lg font-bold">{t("touchTitle")}</h3>
            <ul className="flex flex-col gap-4">
              {TOUCHPOINTS.map((v, i) => (
                <li key={i} className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_auto] items-center gap-3">
                  <span className="truncate text-sm font-semibold">{t(`touchpoints.${i}` as never)}</span>
                  <span className="h-3 overflow-hidden rounded-full bg-ink-50">
                    <span className={cn("block h-full rounded-full", status(v))} style={{ width: `${(v / 5) * 100}%` }} />
                  </span>
                  <span className="font-display text-lg font-extrabold tabular-nums">{score(locale, v)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="flex flex-col gap-5 rounded-card border border-ink-100 bg-white p-7">
          <h3 className="font-sans text-lg font-bold">{t("topicsTitle")}</h3>
          <ul className="grid gap-4 sm:grid-cols-3">
            {TOPICS.map((topic, i) => (
              <li key={i} className="flex flex-col gap-1.5 rounded-tile bg-ink-50 px-4 py-3.5">
                <span className="flex items-center gap-2.5 font-semibold">
                  <span aria-hidden className={cn("size-3 shrink-0 rounded-full", topic.tone)} />
                  {t(`topics.${i}` as never)}
                </span>
                <span className="ps-[22px] text-sm text-ink-500">{t("mentions", { count: formatCount(locale, topic.count) })}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Product demos on an Ink feature section: five short, self-running screens of the real product. */
export function SoftwareDemoSection() {
  const t = useTranslations("products.softwarePage.demo");
  return (
    <section className="px-3 pt-24 sm:px-6 sm:pt-32">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-10 overflow-hidden rounded-[32px] bg-ink px-4 py-14 text-white sm:rounded-[40px] sm:px-14 sm:py-16">
        <div className="flex max-w-[680px] flex-col gap-3">
          <span className="eyebrow text-zest">{t("eyebrow")}</span>
          <h2 className="text-[clamp(28px,3.6vw,40px)] leading-snug font-bold text-balance">{t("title")}</h2>
          <p className="text-lg leading-[1.85] text-ink-300">{t("body")}</p>
        </div>
        <SoftwareDemo />
      </div>
    </section>
  );
}
