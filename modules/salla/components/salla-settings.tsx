"use client";

import { useActionState, useState, useTransition } from "react";
import { Unplug } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { ConfirmAction } from "@/components/forms/confirm-action";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { idle, type ErrorKey } from "@/lib/forms";
import { formatNumber } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";
import { disconnectSalla, linkClaimedStore, saveSallaSettings } from "../actions";
import { DELAY_DAYS, STORE_SEALS } from "../schemas";

type StoreSeal = (typeof STORE_SEALS)[number];

export type SallaSettingsValues = { linkId: string | null; delayDays: number; locale: Locale; autoSend: boolean; showReviews: boolean; reviewPopups: boolean; storeSeal: StoreSeal };

/** Survey, delay, language and the on switch for a connected Salla store. */
export function SallaSettingsForm({ settings, options }: { settings: SallaSettingsValues; options: { id: string; label: string }[] }) {
  const t = useTranslations("salla.settings");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const locale = useLocale() as Locale;
  const [state, action, pending] = useActionState(saveSallaSettings.bind(null, locale), idle);
  const [autoSend, setAutoSend] = useState(state.values ? state.values.autoSend === "on" : settings.autoSend);
  const [language, setLanguage] = useState<Locale>((state.values?.locale as Locale) ?? settings.locale);
  const [, startTransition] = useTransition();
  // Submitted by hand so a failed save keeps what was chosen (form actions reset the form).
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {state.formError && <FormAlert tone="error">{te(state.formError)}</FormAlert>}
      {state.status === "success" && <FormAlert tone="success">{t("saved")}</FormAlert>}

      <div className="flex flex-col gap-2">
        <Label htmlFor="salla-link">{t("survey")}</Label>
        <NativeSelect id="salla-link" name="linkId" defaultValue={state.values?.linkId ?? settings.linkId ?? ""} aria-invalid={state.fieldErrors?.linkId ? true : undefined}>
          <option value="">{t("pickSurvey")}</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </NativeSelect>
        {state.fieldErrors?.linkId && <p className="text-xs font-medium text-ember-700">{tv(state.fieldErrors.linkId)}</p>}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="salla-delay">{t("delay")}</Label>
          <NativeSelect id="salla-delay" name="delayDays" defaultValue={state.values?.delayDays ?? String(settings.delayDays)}>
            {DELAY_DAYS.map((d) => (
              <option key={d} value={d}>
                {d === 0 ? t("sameDay") : d === 1 ? t("oneDay") : d === 2 ? t("twoDays") : t("daysAfter", { days: formatNumber(locale, d) })}
              </option>
            ))}
          </NativeSelect>
          <p className="text-xs text-muted-foreground">{t("delayHint")}</p>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">{t("language")}</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["ar", "en"] as const).map((option) => (
              <label
                key={option}
                lang={option}
                className={cn(
                  "flex cursor-pointer items-center justify-center rounded-control border px-3 py-2.5 text-sm font-semibold transition-colors duration-[140ms] has-[:focus-visible]:shadow-focus",
                  language === option ? "border-ink bg-zest text-ink" : "border-input hover:bg-ink-50",
                )}
              >
                <input type="radio" name="locale" value={option} checked={language === option} onChange={() => setLanguage(option)} className="sr-only" />
                {option === "ar" ? "العربية" : "English"}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="flex flex-col gap-3 rounded-control border border-border p-4">
        <label className="flex cursor-pointer items-start gap-3 text-sm font-semibold">
          <input type="checkbox" name="autoSend" checked={autoSend} onChange={(e) => setAutoSend(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-ink" />
          {t("autoSend")}
        </label>
        {autoSend && !settings.autoSend && (
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" name="consent" aria-invalid={state.fieldErrors?.consent ? true : undefined} className="mt-0.5 size-4 shrink-0 accent-ink" />
            {t("consent")}
          </label>
        )}
        {autoSend && settings.autoSend && <input type="hidden" name="consent" value="on" />}
        {state.fieldErrors?.consent && <p className="text-xs font-medium text-ember-700">{tv(state.fieldErrors.consent)}</p>}
      </div>

      <div className="flex flex-col gap-2 rounded-control border border-border p-4">
        <label className="flex cursor-pointer items-start gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            name="showReviews"
            defaultChecked={state.values ? state.values.showReviews === "on" : settings.showReviews}
            className="mt-0.5 size-4 shrink-0 accent-ink"
          />
          {t("showReviews")}
        </label>
        <p className="ps-7 text-xs leading-relaxed text-ink-500">{t("showReviewsHelp")}</p>
      </div>

      <div className="flex flex-col gap-2 rounded-control border border-border p-4">
        <label className="flex cursor-pointer items-start gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            name="reviewPopups"
            defaultChecked={state.values ? state.values.reviewPopups === "on" : settings.reviewPopups}
            className="mt-0.5 size-4 shrink-0 accent-ink"
          />
          {t("reviewPopups")}
        </label>
        <p className="ps-7 text-xs leading-relaxed text-ink-500">{t("reviewPopupsHelp")}</p>
      </div>

      <fieldset className="flex flex-col gap-3 rounded-control border border-border p-4">
        <legend className="px-1 text-sm font-semibold">{t("storeSeal")}</legend>
        <p className="text-xs leading-relaxed text-ink-500">{t("storeSealHelp")}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {STORE_SEALS.map((option) => (
            <label
              key={option}
              className="flex cursor-pointer flex-col gap-1 rounded-control border border-border p-3 text-sm transition-colors duration-[140ms] has-[:checked]:border-ink has-[:checked]:bg-zest-50 has-[:focus-visible]:shadow-focus"
            >
              <span className="flex items-center gap-2 font-semibold">
                <input
                  type="radio"
                  name="storeSeal"
                  value={option}
                  defaultChecked={(state.values?.storeSeal ?? settings.storeSeal) === option}
                  className="size-4 accent-ink"
                />
                {t(`storeSealOptions.${option}.label`)}
              </span>
              <span className="text-xs leading-relaxed text-ink-500">{t(`storeSealOptions.${option}.help`)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <SubmitButton pending={pending} className="self-start">{t("save")}</SubmitButton>
    </form>
  );
}

export function DisconnectSalla({ storeName }: { storeName: string }) {
  const t = useTranslations("salla.disconnect");
  const locale = useLocale() as Locale;
  return (
    <ConfirmAction
      trigger={
        <Button variant="ghost" size="sm">
          <Unplug aria-hidden strokeWidth={1.75} />
          {t("button")}
        </Button>
      }
      title={t("title", { store: storeName })}
      description={t("body")}
      confirmLabel={t("confirm")}
      cancelLabel={t("cancel")}
      destructive
      onConfirm={() => disconnectSalla(locale)}
    />
  );
}

/** Confirms linking a store that was installed from the Salla App Store. */
export function ClaimStore({ claim, label }: { claim: string; label: string }) {
  const te = useTranslations("errors");
  const locale = useLocale() as Locale;
  const [error, setError] = useState<ErrorKey | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      {error && <FormAlert tone="error">{te(error)}</FormAlert>}
      <Button
        size="lg"
        className="self-start"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await linkClaimedStore(locale, claim);
            if (result) setError(result);
            else window.history.replaceState(null, "", window.location.pathname);
          })
        }
      >
        {label}
      </Button>
    </div>
  );
}
