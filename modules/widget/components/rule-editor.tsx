"use client";

import { useId, useState, useTransition } from "react";
import { Check, Plus, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { formatCount, formatPercent } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";
import { saveWidgetRule } from "../actions";
import { DELAYS, REPEAT_DAYS, SAMPLES, type Condition, type WidgetRule } from "../rules";

const TRACK_CODE = `Satis.push(["track", "exported_report"]);`;
/** Examples of names the app sends: code, so never translated. */
const EXAMPLES = { event: "exported_report", detail: "plan", value: "free", page: "/reports" };

const field =
  "h-10 rounded-control border border-ink-100 bg-white px-3 text-sm outline-none transition-colors duration-[140ms] focus-visible:border-ultramarine focus-visible:shadow-focus aria-invalid:border-ember-700";

/**
 * When a touchpoint's survey appears inside the app, for whom, where and how often. Written so a
 * team can set it up without a developer: the actions and details the app already sends are
 * offered as suggestions, and a sentence at the top says what the rule does.
 */
export function RuleEditor({ linkId, initial, seenEvents, seenDetails, canManage }: { linkId: string; initial: WidgetRule; seenEvents: string[]; seenDetails: string[]; canManage: boolean }) {
  const t = useTranslations("surveys.shareApp.rules");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const locale = useLocale() as Locale;
  const id = useId();
  const [rule, setRule] = useState<WidgetRule>(initial);
  const [targeted, setTargeted] = useState(initial.audience.length > 0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const set = (patch: Partial<WidgetRule>) => {
    setRule((r) => ({ ...r, ...patch }));
    setSaved(false);
  };
  const setCondition = (i: number, patch: Partial<Condition>) => set({ audience: rule.audience.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  const audience = targeted ? rule.audience : [];

  const delayLabel = (s: number) => (s < 60 ? t("seconds", { count: formatCount(locale, s) }) : s === 60 ? t("minute") : t("minutes", { count: formatCount(locale, s / 60) }));
  const percent = (n: number) => formatPercent(locale, n / 100, 0);

  const parts = [
    rule.trigger === "button" ? t("summary.button") : rule.trigger === "time" ? t("summary.time", { delay: delayLabel(rule.delay) }) : t("summary.event", { event: rule.event || "…" }),
  ];
  const filled = audience.filter((c) => c.key && c.value);
  if (filled.length)
    parts.push(t("summary.who", { conditions: filled.map((c) => t(c.op === "is" ? "conditionIs" : "conditionIsNot", { key: c.key, value: c.value })).join(t("summary.and")) }));
  if (rule.page) parts.push(t("summary.page", { page: rule.page }));
  if (rule.trigger !== "button") {
    parts.push(t("summary.repeat", { days: formatCount(locale, rule.repeatDays) }));
    if (rule.sample < 100) parts.push(t("summary.sample", { percent: percent(rule.sample) }));
  }

  function save() {
    setErrors({});
    startTransition(async () => {
      const result = await saveWidgetRule(locale, linkId, { ...rule, event: rule.event ?? "", page: rule.page ?? "", audience });
      if (result.ok) {
        setSaved(true);
        return;
      }
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(result.fieldErrors ?? {})) if (v) next[k] = tv(v);
      if (result.error) next.form = te(result.error);
      setErrors(next);
    });
  }

  const triggers = [
    { value: "button", label: t("button"), hint: t("buttonHint") },
    { value: "time", label: t("time"), hint: t("timeHint") },
    { value: "event", label: t("event"), hint: t("eventHint") },
  ] as const;

  return (
    <fieldset disabled={!canManage || pending} className="flex min-w-0 flex-col gap-5">
      <p className="rounded-control bg-ink-50 px-4 py-3 text-sm font-semibold" aria-live="polite">
        {parts.join(locale === "ar" ? "، " : ", ") + "."}
      </p>

      <div className="flex flex-col gap-2">
        <h4 className="font-sans text-sm font-semibold">{t("title")}</h4>
        <div className="grid gap-2 md:grid-cols-3">
          {triggers.map((o) => (
            <label
              key={o.value}
              className={cn(
                "flex cursor-pointer flex-col gap-1 rounded-control border px-4 py-3 transition-colors duration-[140ms] has-[:focus-visible]:shadow-focus",
                rule.trigger === o.value ? "border-ultramarine bg-ultra-50" : "border-border bg-white hover:bg-ink-50",
              )}
            >
              <input type="radio" name={`${id}-trigger`} value={o.value} checked={rule.trigger === o.value} onChange={() => set({ trigger: o.value })} className="sr-only" />
              <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                {o.label}
                {rule.trigger === o.value && <Check aria-hidden strokeWidth={1.75} className="size-4 text-ultramarine" />}
              </span>
              <span className="text-[13px] text-ink-500">{o.hint}</span>
            </label>
          ))}
        </div>

        {rule.trigger === "time" && (
          <label className="flex flex-col gap-2 pt-2 text-sm font-semibold sm:max-w-60">
            {t("delay")}
            <select className={field} value={rule.delay} onChange={(e) => set({ delay: Number(e.target.value) })}>
              {DELAYS.map((s) => (
                <option key={s} value={s}>
                  {delayLabel(s)}
                </option>
              ))}
            </select>
          </label>
        )}

        {rule.trigger === "event" && (
          <div className="flex flex-col gap-2 pt-2">
            <label htmlFor={`${id}-event`} className="text-sm font-semibold">
              {t("eventName")}
            </label>
            <input
              id={`${id}-event`}
              dir="ltr"
              list={`${id}-events`}
              className={cn(field, "font-mono sm:max-w-80")}
              placeholder={EXAMPLES.event}
              value={rule.event ?? ""}
              aria-invalid={!!errors.event}
              aria-describedby={`${id}-event-help`}
              onChange={(e) => set({ event: e.target.value })}
            />
            <datalist id={`${id}-events`}>
              {seenEvents.map((e) => (
                <option key={e} value={e} />
              ))}
            </datalist>
            {errors.event && <p className="text-[13px] text-ember-700">{errors.event}</p>}
            <div id={`${id}-event-help`} className="flex flex-col gap-2 text-[13px] text-ink-500">
              {seenEvents.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span>{t("seenEvents")}</span>
                  {seenEvents.map((e) => (
                    <button key={e} type="button" onClick={() => set({ event: e })} className="rounded-full border border-ink-100 bg-white px-2.5 py-0.5 font-mono text-xs text-ink hover:bg-ink-50 focus-visible:shadow-focus outline-none">
                      <bdi dir="ltr">{e}</bdi>
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <span>{t("noEvents")}</span>
                  <code dir="ltr" className="w-fit rounded-control bg-ink px-3 py-2 text-start font-mono text-xs text-white">
                    {TRACK_CODE}
                  </code>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <h4 className="font-sans text-sm font-semibold">{t("who")}</h4>
        <div className="flex flex-wrap gap-2">
          {[false, true].map((v) => (
            <label
              key={String(v)}
              className={cn(
                "cursor-pointer rounded-control border px-3 py-1.5 text-sm font-semibold has-[:focus-visible]:shadow-focus",
                targeted === v ? "border-ultramarine bg-ultra-50 text-ultramarine" : "border-ink-100 bg-white hover:bg-ink-50",
              )}
            >
              <input
                type="radio"
                name={`${id}-who`}
                checked={targeted === v}
                onChange={() => {
                  setTargeted(v);
                  setSaved(false);
                  if (v && rule.audience.length === 0) set({ audience: [{ key: seenDetails.includes("plan") ? "plan" : "", op: "is", value: "" }] });
                }}
                className="sr-only"
              />
              {v ? t("some") : t("everyone")}
            </label>
          ))}
        </div>
        {targeted && (
          <div className="flex flex-col gap-2 pt-1">
            {rule.audience.map((c, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <input
                  dir="ltr"
                  list={`${id}-details`}
                  aria-label={t("detail")}
                  placeholder={EXAMPLES.detail}
                  className={cn(field, "w-36 font-mono")}
                  value={c.key}
                  onChange={(e) => setCondition(i, { key: e.target.value })}
                />
                <select aria-label={t("is")} className={cn(field, "w-28")} value={c.op} onChange={(e) => setCondition(i, { op: e.target.value as Condition["op"] })}>
                  <option value="is">{t("is")}</option>
                  <option value="is_not">{t("isNot")}</option>
                </select>
                <input
                  dir="ltr"
                  aria-label={t("value")}
                  placeholder={EXAMPLES.value}
                  className={cn(field, "w-36")}
                  value={c.value}
                  onChange={(e) => setCondition(i, { value: e.target.value })}
                />
                <button
                  type="button"
                  aria-label={t("removeCondition")}
                  onClick={() => {
                    const next = rule.audience.filter((_, j) => j !== i);
                    set({ audience: next });
                    if (!next.length) setTargeted(false);
                  }}
                  className="grid size-9 place-items-center rounded-control text-ink-500 outline-none hover:bg-ink-50 focus-visible:shadow-focus"
                >
                  <X aria-hidden strokeWidth={1.75} className="size-4" />
                </button>
              </div>
            ))}
            <datalist id={`${id}-details`}>
              {seenDetails.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
            {errors.audience && <p className="text-[13px] text-ember-700">{errors.audience}</p>}
            {rule.audience.length < 3 && (
              <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => set({ audience: [...rule.audience, { key: "", op: "is", value: "" }] })}>
                <Plus aria-hidden strokeWidth={1.75} />
                {t("addCondition")}
              </Button>
            )}
            {seenDetails.length > 0 && (
              <p className="text-[13px] text-ink-500">
                {t("seenDetails")} <bdi dir="ltr" className="font-mono">{seenDetails.join(", ")}</bdi>
              </p>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <label className="flex flex-col gap-2 text-sm font-semibold">
          <span>
            {t("pages")} <span className="font-normal text-ink-500">· {t("pagesOptional")}</span>
          </span>
          <input dir="ltr" className={cn(field, "font-mono")} placeholder={EXAMPLES.page} value={rule.page ?? ""} aria-invalid={!!errors.page} onChange={(e) => set({ page: e.target.value })} />
          {errors.page && <span className="text-[13px] font-normal text-ember-700">{errors.page}</span>}
        </label>
        {rule.trigger !== "button" && (
          <>
            <label className="flex flex-col gap-2 text-sm font-semibold">
              {t("repeat")}
              <select className={field} value={rule.repeatDays} onChange={(e) => set({ repeatDays: Number(e.target.value) })}>
                {REPEAT_DAYS.map((d) => (
                  <option key={d} value={d}>
                    {t("days", { count: formatCount(locale, d) })}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-2 text-sm font-semibold">
              {t("sample")}
              <select className={field} value={rule.sample} onChange={(e) => set({ sample: Number(e.target.value) })}>
                {SAMPLES.map((s) => (
                  <option key={s} value={s}>
                    {t("samplePercent", { percent: percent(s) })}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
      </div>

      {canManage && (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={save}>
            {pending ? t("saving") : t("save")}
          </Button>
          <span aria-live="polite" className={cn("text-[13px]", errors.form ? "text-ember-700" : "text-mint-700")}>
            {errors.form ?? (saved ? t("saved") : "")}
          </span>
        </div>
      )}
    </fieldset>
  );
}
