import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatCount, formatNumber } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

export const WRAP = "mx-auto w-full max-w-[1240px] px-4 sm:px-6";

/** A score out of 5 with one decimal (4.6), Western digits. */
export const score = (locale: ReturnType<typeof useLocale>, v: number) => formatNumber(locale, v, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Data status colours: Mint good, Zest neutral, Ember needs attention. */
export const status = (v: number) => (v >= 4.4 ? "bg-mint" : v >= 4 ? "bg-zest" : "bg-ember");

const STEP_TONES = ["bg-zest text-ink", "bg-ultramarine text-white", "bg-ember text-ink", "bg-ink text-white", "bg-mint text-ink"];

/**
 * An example story told in numbered steps, each with the screen it happens on.
 * Messages live under `namespace`: eyebrow, title, body and steps.N.{time,title,body}.
 */
export function StoryTimeline({ namespace, visuals }: { namespace: string; visuals: ReactNode[] }) {
  const t = useTranslations(namespace as never) as unknown as (key: string) => string;
  const locale = useLocale();
  return (
    <section className={cn(WRAP, "flex flex-col gap-12 pt-24 sm:pt-32")}>
      <div className="flex max-w-[640px] flex-col gap-3">
        <span className="eyebrow text-ink-500">{t("eyebrow")}</span>
        <h2 className="text-[clamp(28px,3.6vw,40px)] leading-snug font-bold text-balance">{t("title")}</h2>
        <p className="text-lg leading-[1.85] text-ink-500">{t("body")}</p>
      </div>
      <ol className="relative flex flex-col">
        <span aria-hidden className="absolute start-[27px] top-4 bottom-4 w-0.5 bg-ink-100 sm:start-[35px]" />
        {visuals.map((visual, i) => (
          <li key={i} className="relative grid gap-5 pb-12 ps-16 last:pb-0 sm:ps-24 md:grid-cols-[minmax(0,1fr)_minmax(0,380px)] md:items-center md:gap-12">
            <span
              className={cn(
                "absolute start-0 top-0 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white text-center font-display text-xl font-extrabold sm:h-[72px] sm:w-[72px] sm:text-2xl",
                STEP_TONES[i % STEP_TONES.length],
              )}
            >
              {formatCount(locale, i + 1)}
            </span>
            <div className="flex flex-col gap-2 pt-1 sm:pt-3 md:pt-0">
              <span className="eyebrow text-ink-500">{t(`steps.${i}.time`)}</span>
              <h3 className="font-sans text-[clamp(22px,2.4vw,28px)] leading-snug font-bold">{t(`steps.${i}.title`)}</h3>
              <p className="max-w-[52ch] text-lg leading-[1.85] text-ink-500">{t(`steps.${i}.body`)}</p>
            </div>
            <div aria-hidden>{visual}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
