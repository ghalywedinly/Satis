"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatCount } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/routing";
import { saveWidgetCap } from "../actions";
import { CAP_DAYS } from "../rules";

/** The business-wide limit on how often any one customer sees a survey. */
export function CapSelect({ initial, canEdit }: { initial: number; canEdit: boolean }) {
  const t = useTranslations("surveys.shareApp.rules");
  const locale = useLocale() as Locale;
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="widget-cap" className="text-sm font-semibold">
        {t("capTitle")}
      </label>
      <p id="widget-cap-hint" className="text-[13px] text-ink-500">
        {t("capBody")}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <select
          id="widget-cap"
          aria-describedby="widget-cap-hint"
          disabled={!canEdit || pending}
          value={value}
          onChange={(e) => {
            const days = Number(e.target.value);
            setValue(days);
            setSaved(false);
            startTransition(async () => {
              const result = await saveWidgetCap(locale, days);
              setSaved(result.ok);
            });
          }}
          className="h-10 rounded-control border border-ink-100 bg-white px-3 text-sm outline-none focus-visible:border-ultramarine focus-visible:shadow-focus"
        >
          {CAP_DAYS.map((d) => (
            <option key={d} value={d}>
              {d === 0 ? t("capNone") : t("capDays", { count: formatCount(locale, d) })}
            </option>
          ))}
        </select>
        <span aria-live="polite" className="text-[13px] text-mint-700">
          {saved ? t("capSaved") : ""}
        </span>
      </div>
    </div>
  );
}
