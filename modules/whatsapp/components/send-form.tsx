"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { MessageCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { FormAlert } from "@/components/forms/form-alert";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { idle } from "@/lib/forms";
import type { Locale } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";
import { sendWhatsAppRequest } from "../actions";

export type SendOption = { id: string; label: string };

/** A team member types the customer's number and sends the rating request. */
export function SendForm({ options, disabled }: { options: SendOption[]; disabled: boolean }) {
  const t = useTranslations("whatsapp.send");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const locale = useLocale() as Locale;
  const [state, action, pending] = useActionState(sendWhatsAppRequest.bind(null, locale), idle);
  const [language, setLanguage] = useState<Locale>((state.values?.locale as Locale) ?? locale);
  const form = useRef<HTMLFormElement>(null);
  const [, startTransition] = useTransition();
  // Submitted by hand so a failed send keeps what was typed (form actions reset the form).
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };
  // After a successful send the number, order and consent are cleared for the next customer.
  useEffect(() => {
    if (state.status === "success") form.current?.reset();
  }, [state]);

  if (options.length === 0) return <p className="text-muted-foreground">{t("noPlaces")}</p>;

  return (
    <form ref={form} onSubmit={submit} noValidate className="flex flex-col gap-5">
      {state.formError && <FormAlert tone="error">{te(state.formError)}</FormAlert>}
      {state.status === "success" && <FormAlert tone="success">{t("sent")}</FormAlert>}

      {options.length > 1 ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="whatsapp-link">{t("place")}</Label>
          <NativeSelect id="whatsapp-link" name="linkId" defaultValue={state.values?.linkId ?? options[0].id}>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </NativeSelect>
        </div>
      ) : (
        <input type="hidden" name="linkId" value={options[0].id} />
      )}

      <FormField
        label={t("phone")}
        hint={t("phoneHint")}
        error={state.fieldErrors?.phone}
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        dir="ltr"
        defaultValue={state.status === "error" ? state.values?.phone : undefined}
        className="h-12 text-lg tabular text-start"
      />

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

      <FormField label={t("orderRef")} hint={t("orderRefHint")} error={state.fieldErrors?.orderRef} name="orderRef" maxLength={60} dir="auto" autoComplete="off" defaultValue={state.values?.orderRef} />

      <div className="flex flex-col gap-1.5">
        <label className="flex cursor-pointer items-start gap-3 text-sm font-medium">
          <input type="checkbox" name="consent" aria-invalid={state.fieldErrors?.consent ? true : undefined} className="mt-0.5 size-4 shrink-0 accent-ink" />
          {t("consent")}
        </label>
        {state.fieldErrors?.consent && <p className="text-xs font-medium text-ember-700">{tv(state.fieldErrors.consent)}</p>}
      </div>

      <SubmitButton pending={pending} {...(disabled ? { disabled: true } : {})} className="self-start">
        <MessageCircle aria-hidden strokeWidth={1.75} />
        {t("submit")}
      </SubmitButton>
    </form>
  );
}
