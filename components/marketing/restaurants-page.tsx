import { BellRing, Check, Clock, Gift, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatCount, formatNumber, formatPercent } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

const WRAP = "mx-auto w-full max-w-[1240px] px-4 sm:px-6";

const score = (locale: ReturnType<typeof useLocale>, v: number) => formatNumber(locale, v, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Data status colours: Mint good, Zest neutral, Ember needs attention. */
const status = (v: number) => (v >= 4.4 ? "bg-mint" : v >= 4 ? "bg-zest" : "bg-ember");

function Stars({ filled, className }: { filled: number; className?: string }) {
  return (
    <span aria-hidden className={cn("flex gap-1", className)}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} strokeWidth={0} className={cn("size-6", i < filled ? "fill-zest" : "fill-linen")} />
      ))}
    </span>
  );
}

/** One evening at a branch, told minute by minute, each beat with the screen it happens on. */
export function RestaurantStory() {
  const t = useTranslations("products.restaurantsPage.story");
  const locale = useLocale();
  const visuals = [
    <div key="wait" className="flex items-center gap-4 rounded-card border border-ink-100 bg-white p-5">
      <span className="flex size-12 items-center justify-center rounded-tile bg-ember text-ink">
        <Clock strokeWidth={1.75} className="size-6" />
      </span>
      <div className="flex flex-col">
        <span className="font-bold">{t("table")}</span>
        <span className="text-sm text-ink-500">{t("waiting", { minutes: formatCount(locale, 25) })}</span>
      </div>
    </div>,
    <div key="rate" className="flex flex-col gap-3 rounded-card border border-ink-100 bg-white p-5">
      <span className="font-bold">{t("question")}</span>
      <Stars filled={2} />
    </div>,
    <div key="alert" className="flex items-start gap-4 rounded-card bg-ink p-5 text-white">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-tile bg-ember text-ink">
        <BellRing strokeWidth={1.75} className="size-6" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center justify-between gap-3 font-bold">
          {t("alertTitle")}
          <span className="text-xs font-semibold text-ink-300">{t("alertTime")}</span>
        </span>
        <span className="text-sm text-ink-200">{t("alertBody", { score: score(locale, 2) })}</span>
      </div>
    </div>,
    <ul key="fix" className="flex flex-col gap-3 rounded-card border border-ink-100 bg-white p-5">
      {[t("visited"), t("dessert")].map((line) => (
        <li key={line} className="flex items-center gap-3 font-semibold">
          <span className="flex size-7 items-center justify-center rounded-full bg-mint text-ink">
            <Check strokeWidth={2.25} className="size-4" />
          </span>
          {line}
        </li>
      ))}
    </ul>,
    <div key="happy" className="flex flex-col gap-3 rounded-card border border-ink-100 bg-white p-5">
      <Stars filled={5} />
      <span className="flex items-center gap-2.5 text-sm font-semibold">
        <span className="flex size-7 items-center justify-center rounded-full bg-zest text-ink">
          <Gift strokeWidth={1.75} className="size-4" />
        </span>
        {t("thanks", { percent: formatPercent(locale, 0.1, 0) })}
      </span>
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
                "absolute start-0 top-0 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white text-center font-display text-[13px] leading-tight font-extrabold sm:h-[72px] sm:w-[72px] sm:text-sm",
                ["bg-ember text-ink", "bg-zest text-ink", "bg-ink text-white", "bg-mint text-ink", "bg-ultramarine text-white"][i],
              )}
            >
              {t(`steps.${i}.time` as never)}
            </span>
            <div className="flex flex-col gap-2 pt-2 sm:pt-4 md:pt-0">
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
