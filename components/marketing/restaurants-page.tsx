import { ArrowRight, Check, MessageSquareQuote, QrCode } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatCount, formatNumber } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

const WRAP = "mx-auto w-full max-w-[1240px] px-4 sm:px-6";

const score = (locale: ReturnType<typeof useLocale>, v: number) => formatNumber(locale, v, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Data status colours: Mint good, Zest neutral, Ember needs attention. */
const status = (v: number) => (v >= 4.4 ? "bg-mint" : v >= 4 ? "bg-zest" : "bg-ember");

/** An example improvement story: six weeks from first ratings to a better wait time, each step with the screen it shows on. */
export function RestaurantStory() {
  const t = useTranslations("products.restaurantsPage.story");
  const locale = useLocale();
  const rows = [
    { label: t("food"), v: 4.6 },
    { label: t("service"), v: 4.4 },
    { label: t("wait"), v: 3.6 },
  ];
  const visuals = [
    <div key="responses" className="flex items-center gap-4 rounded-card border border-ink-100 bg-white p-5">
      <span className="flex size-12 items-center justify-center rounded-tile bg-zest text-ink">
        <QrCode strokeWidth={1.75} className="size-6" />
      </span>
      <div className="flex flex-col">
        <span className="font-display text-2xl font-extrabold tabular-nums">{formatCount(locale, 412)}</span>
        <span className="text-sm text-ink-500">{t("responses")}</span>
      </div>
    </div>,
    <ul key="scores" className="flex flex-col gap-3 rounded-card border border-ink-100 bg-white p-5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)_auto] items-center gap-3">
          <span className="truncate text-sm font-semibold">{r.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-ink-50">
            <span className={cn("block h-full rounded-full", status(r.v))} style={{ width: `${(r.v / 5) * 100}%` }} />
          </span>
          <span className="font-display font-extrabold tabular-nums">{score(locale, r.v)}</span>
        </li>
      ))}
    </ul>,
    <figure key="quote" className="flex flex-col gap-3 rounded-card border border-ink-100 bg-white p-5">
      <span className="flex items-center gap-2 text-ink-500">
        <MessageSquareQuote strokeWidth={1.75} className="size-5" />
        <span className="rounded-full bg-ember-50 px-2.5 py-0.5 text-xs font-semibold text-ink">{t("quoteTag")}</span>
      </span>
      <blockquote className="leading-relaxed font-semibold">{t("quote")}</blockquote>
    </figure>,
    <ul key="change" className="flex flex-col gap-3 rounded-card border border-ink-100 bg-white p-5">
      {[t("change1"), t("change2")].map((line) => (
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
        { label: t("wait"), from: 3.6, to: 4.4 },
        { label: t("score"), from: 4.2, to: 4.6 },
      ].map((r) => (
        <div key={r.label} className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ink-300">{r.label}</span>
          <span className="flex items-center gap-2 font-display text-2xl font-extrabold tabular-nums">
            <span className="text-ink-400">{score(locale, r.from)}</span>
            <ArrowRight aria-hidden strokeWidth={2} className="size-4 text-ink-400 rtl:-scale-x-100" />
            <span className="text-mint">{score(locale, r.to)}</span>
          </span>
        </div>
      ))}
    </div>,
  ];
  return (
    <section className={cn(WRAP, "flex flex-col gap-12 pt-24 sm:pt-32")}>
      <div className="flex max-w-[640px] flex-col gap-3">
        <span className="eyebrow text-ink-500">{t("eyebrow")}</span>
        <h2 className="text-[clamp(28px,3.6vw,40px)] leading-snug font-bold text-balance">{t("title")}</h2>
        <p className="text-lg leading-[1.85] text-ink-500">{t("body")}</p>
      </div>
      <ol className="relative flex flex-col">
        <span aria-hidden className="absolute start-[27px] top-4 bottom-4 w-0.5 bg-ink-100 sm:start-[35px]" />
        {[0, 1, 2, 3, 4].map((i) => (
          <li key={i} className="relative grid gap-5 pb-12 ps-16 last:pb-0 sm:ps-24 md:grid-cols-[minmax(0,1fr)_minmax(0,380px)] md:items-center md:gap-12">
            <span
              className={cn(
                "absolute start-0 top-0 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white text-center font-display text-xl font-extrabold sm:h-[72px] sm:w-[72px] sm:text-2xl",
                ["bg-zest text-ink", "bg-ultramarine text-white", "bg-ember text-ink", "bg-ink text-white", "bg-mint text-ink"][i],
              )}
            >
              {formatCount(locale, i + 1)}
            </span>
            <div className="flex flex-col gap-2 pt-1 sm:pt-3 md:pt-0">
              <span className="eyebrow text-ink-500">{t(`steps.${i}.time` as never)}</span>
              <h3 className="font-sans text-[clamp(22px,2.4vw,28px)] leading-snug font-bold">{t(`steps.${i}.title` as never)}</h3>
              <p className="max-w-[52ch] text-lg leading-[1.85] text-ink-500">{t(`steps.${i}.body` as never)}</p>
            </div>
            <div aria-hidden>{visuals[i]}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const BRANCHES = [4.7, 4.5, 4.1, 3.8];
const HOURS = [4.6, 4.7, 4.6, 4.5, 4.6, 4.5, 4.4, 4.3, 4.0, 3.6, 3.9, 4.3, 4.5];
const TOPICS = [
  { count: 54, tone: "bg-mint" },
  { count: 38, tone: "bg-ember" },
  { count: 12, tone: "bg-zest" },
];

/** What the owner sees the next morning: branches, hours and topics, with example data. */
export function RestaurantMorning() {
  const t = useTranslations("products.restaurantsPage.morning");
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
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="flex flex-col gap-5 rounded-card border border-ink-100 bg-white p-7">
            <h3 className="font-sans text-lg font-bold">{t("branchesTitle")}</h3>
            <ul className="flex flex-col gap-4">
              {BRANCHES.map((v, i) => (
                <li key={i} className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_auto] items-center gap-3">
                  <span className="truncate text-sm font-semibold">{t(`branches.${i}` as never)}</span>
                  <span className="h-3 overflow-hidden rounded-full bg-ink-50">
                    <span className={cn("block h-full rounded-full", status(v))} style={{ width: `${(v / 5) * 100}%` }} />
                  </span>
                  <span className="font-display text-lg font-extrabold tabular-nums">{score(locale, v)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-5 rounded-card border border-ink-100 bg-white p-7">
            <h3 className="font-sans text-lg font-bold">{t("hoursTitle")}</h3>
            <div aria-hidden className="flex h-40 items-end gap-1.5 sm:gap-2">
              {HOURS.map((v, i) => (
                <span key={i} className={cn("flex-1 rounded-t-[6px]", status(v))} style={{ height: `${((v - 3) / 2) * 100}%` }} />
              ))}
            </div>
            <div className="flex justify-between text-xs font-semibold text-ink-500">
              <span>{t("hourStart")}</span>
              <span>{t("hourMid")}</span>
              <span>{t("hourEnd")}</span>
            </div>
            <p className="rounded-tile bg-ember-50 px-4 py-3 text-sm leading-relaxed font-semibold text-ink">{t("hoursNote")}</p>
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
