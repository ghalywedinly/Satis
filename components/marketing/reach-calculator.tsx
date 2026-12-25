"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatCount, formatPercent } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/routing";

export type ReachField = { key: string; min: number; max: number; step: number; initial: number; percent?: boolean };

/**
 * "How many customers will you hear from?": a rough monthly estimate from the visitor's own numbers.
 * The result is the product of every field (percent fields as ratios) times `factor`.
 * Messages live under `namespace`: eyebrow, title, body, one label per field key, resultLabel, resultBody ({count}) and note.
 */
export function ReachCalculator({ namespace, fields, factor = 1 }: { namespace: string; fields: ReachField[]; factor?: number }) {
  const t = useTranslations(namespace as never) as unknown as (key: string, values?: Record<string, string>) => string;
  const locale = useLocale() as Locale;
  const id = useId();
  const [values, setValues] = useState<Record<string, number>>(() => Object.fromEntries(fields.map((f) => [f.key, f.initial])));

  const heard = Math.round(fields.reduce((total, f) => total * (f.percent ? values[f.key] / 100 : values[f.key]), factor));
  const display = (f: ReachField) => (f.percent ? formatPercent(locale, values[f.key] / 100, 0) : formatCount(locale, values[f.key]));

  return (
    <section className="mx-auto w-full max-w-[1240px] px-4 pt-24 sm:px-6 sm:pt-32">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-16">
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <span className="eyebrow text-ink-500">{t("eyebrow")}</span>
            <h2 className="text-[clamp(28px,3.6vw,40px)] leading-snug font-bold">{t("title")}</h2>
            <p className="text-lg leading-[1.85] text-ink-500">{t("body")}</p>
          </div>
          <div className="flex flex-col gap-6">
            {fields.map((f) => (
              <div key={f.key} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-4">
                  <label htmlFor={`${id}-${f.key}`} className="font-semibold">
                    {t(f.key)}
                  </label>
                  <output htmlFor={`${id}-${f.key}`} className="font-display text-lg font-extrabold tabular-nums">
                    {display(f)}
                  </output>
                </div>
                <input
                  id={`${id}-${f.key}`}
                  type="range"
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  value={values[f.key]}
                  aria-valuetext={display(f)}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: Number(e.target.value) }))}
                  className="h-2 w-full cursor-pointer accent-ultramarine"
                />
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-6 rounded-[28px] bg-ink p-8 text-white sm:p-12" aria-live="polite">
          <span className="eyebrow text-ink-300">{t("resultLabel")}</span>
          <span className="font-display text-[clamp(56px,7vw,88px)] leading-none font-extrabold tracking-[-0.04em] text-zest tabular-nums">{formatCount(locale, heard)}</span>
          <p className="text-lg leading-[1.85] text-ink-200">{t("resultBody", { count: formatCount(locale, heard) })}</p>
          <p className="border-t border-ink-700 pt-6 text-lg leading-[1.85] font-semibold">{t("note")}</p>
        </div>
      </div>
    </section>
  );
}
