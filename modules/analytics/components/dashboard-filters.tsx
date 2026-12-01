"use client";

import Form from "next/form";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { PERIODS, type DashboardFilters } from "../period";

type Option = { id: string; name: string };

/**
 * One row of filters above the dashboard: the period as a segmented control (radio buttons, so
 * arrow keys move between them), then the branch and survey menus. Everything applies on change,
 * except a custom range, which applies with its button.
 */
export function DashboardFilterBar({ filters, today, locations, surveys }: { filters: DashboardFilters; today: string; locations: Option[]; surveys: Option[] }) {
  const t = useTranslations("dashboard.filters");
  const [period, setPeriod] = useState(filters.period);
  const submit = (e: React.ChangeEvent<HTMLSelectElement>) => e.currentTarget.form?.requestSubmit();

  return (
    <Form action="" replace scroll={false} aria-label={t("label")} className="flex flex-wrap items-center gap-2.5">
      <fieldset className="flex flex-wrap gap-0.5 rounded-control border border-ink-100 bg-white p-1">
        <legend className="sr-only">{t("period")}</legend>
        {PERIODS.map((p) => (
          <label
            key={p}
            className={cn(
              "relative flex h-9 cursor-pointer items-center rounded-[8px] px-3.5 text-sm transition-colors duration-[140ms] ease-[var(--ease-standard)] has-[:focus-visible]:shadow-focus",
              period === p ? "bg-ink font-semibold text-white" : "text-ink-700 hover:bg-ink-50",
            )}
          >
            <input
              type="radio"
              name="period"
              value={p}
              checked={period === p}
              onChange={(e) => {
                setPeriod(p);
                if (p !== "custom") e.currentTarget.form?.requestSubmit();
              }}
              className="sr-only"
            />
            {t(`periods.${p}`)}
          </label>
        ))}
      </fieldset>

      {period === "custom" && (
        <div className="flex flex-wrap items-end gap-2.5">
          <label className="flex flex-col gap-1 text-xs font-medium text-ink-600">
            {t("from")}
            <Input type="date" name="from" required max={today} defaultValue={filters.from} className="w-40 bg-white" />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-ink-600">
            {t("to")}
            <Input type="date" name="to" required max={today} defaultValue={filters.to ?? today} className="w-40 bg-white" />
          </label>
          <Button type="submit" variant="outline">
            {t("apply")}
          </Button>
        </div>
      )}

      <label className="min-w-40 flex-1 sm:max-w-56">
        <span className="sr-only">{t("location")}</span>
        <NativeSelect name="location" defaultValue={filters.location ?? ""} onChange={submit} className="bg-white">
          <option value="">{t("allLocations")}</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </NativeSelect>
      </label>
      <label className="min-w-40 flex-1 sm:max-w-56">
        <span className="sr-only">{t("survey")}</span>
        <NativeSelect name="survey" defaultValue={filters.survey ?? ""} onChange={submit} className="bg-white">
          <option value="">{t("allSurveys")}</option>
          {surveys.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </NativeSelect>
      </label>
    </Form>
  );
}
