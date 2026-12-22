"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatCount, formatPercent, formatSar } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/routing";

type Field = { key: "guests" | "branches" | "bill" | "unhappy"; min: number; max: number; step: number };

const FIELDS: Field[] = [
  { key: "guests", min: 50, max: 1000, step: 10 },
  { key: "branches", min: 1, max: 30, step: 1 },
  { key: "bill", min: 20, max: 300, step: 5 },
  { key: "unhappy", min: 1, max: 20, step: 1 },
];

/** A rough monthly estimate from the owner's own numbers: guests who leave unhappy, and the visits lost if half never return. */
export function RestaurantCalculator() {
  const t = useTranslations("products.restaurantsPage.calculator");
  const locale = useLocale() as Locale;
  const id = useId();
  const [values, setValues] = useState({ guests: 250, branches: 3, bill: 60, unhappy: 5 });

  const unhappyGuests = Math.round(values.guests * values.branches * 30 * (values.unhappy / 100));
  const lost = Math.round((unhappyGuests / 2) * values.bill);

  const display = (key: Field["key"], v: number) =>
    key === "bill" ? formatSar(locale, v * 100) : key === "unhappy" ? formatPercent(locale, v / 100, 0) : formatCount(locale, v);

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
            {FIELDS.map((f) => (
              <div key={f.key} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-4">
                  <label htmlFor={`${id}-${f.key}`} className="font-semibold">
                    {t(f.key)}
                  </label>
                  <output htmlFor={`${id}-${f.key}`} className="font-display text-lg font-extrabold tabular-nums">
                    {display(f.key, values[f.key])}
                  </output>
                </div>
                <input
                  id={`${id}-${f.key}`}
                  type="range"
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  value={values[f.key]}
                  aria-valuetext={display(f.key, values[f.key])}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: Number(e.target.value) }))}
                  className="h-2 w-full cursor-pointer accent-ultramarine"
                />
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-6 rounded-[28px] bg-ink p-8 text-white sm:p-12" aria-live="polite">
          <span className="eyebrow text-ink-300">{t("resultLabel")}</span>
          <span className="font-display text-[clamp(44px,6vw,72px)] leading-none font-extrabold tracking-[-0.04em] text-zest tabular-nums">{formatSar(locale, lost * 100)}</span>
          <p className="text-lg leading-[1.85] text-ink-200">
            {t("resultUnhappy", { count: formatCount(locale, unhappyGuests) })} {t("resultBody", { amount: formatSar(locale, lost * 100) })}
          </p>
          <p className="border-t border-ink-700 pt-6 text-lg leading-[1.85] font-semibold">{t("note")}</p>
        </div>
      </div>
    </section>
  );
}
