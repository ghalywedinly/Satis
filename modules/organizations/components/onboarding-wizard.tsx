"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  AppWindow,
  BedDouble,
  ChevronLeft,
  Coffee,
  Dumbbell,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Stethoscope,
  Store,
  Ticket,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { FormAlert } from "@/components/forms/form-alert";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { idle } from "@/lib/forms";
import { formatCount } from "@/lib/i18n/format";
import { trackClient } from "@/lib/observability/client";
import { cn } from "@/lib/utils";
import type { BusinessType, ProductLine } from "@/types/database";
import { createOrganization, type CreateOrganizationField } from "../actions";
import { ONBOARDING_STEPS, OnboardingProgress } from "./onboarding-progress";
import { BUSINESS_TYPES, PRODUCT_LINES } from "../schemas";

const ICONS: Record<BusinessType, LucideIcon> = {
  restaurant: UtensilsCrossed,
  cafe: Coffee,
  retail: ShoppingBag,
  clinic: Stethoscope,
  beauty: Sparkles,
  hotel: BedDouble,
  gym: Dumbbell,
  entertainment: Ticket,
  other: Store,
};

const PRODUCTS: Record<ProductLine, { Icon: LucideIcon; tone: string }> = {
  stores: { Icon: Store, tone: "bg-zest text-ink" },
  online: { Icon: ShoppingCart, tone: "bg-ember text-ink" },
  software: { Icon: AppWindow, tone: "bg-ultramarine text-white" },
};

const STEPS = ["welcome", "product", "name", "type", "location"] as const;
const TYPE_STEP = 3;
const FIELD_STEP: Record<CreateOrganizationField, number> = { productLine: 1, name: 2, businessType: 3, locationName: 4, locationCity: 4 };

/**
 * Onboarding steps 1–5: welcome, product (stores, online or software), name, kind of business,
 * first location. Software skips the kind of business and names a touchpoint instead of a branch;
 * online names a sales channel. `initialProduct` comes from ?product= (links from product pages).
 */
export function OnboardingWizard({ skipWelcome, initialProduct }: { skipWelcome: boolean; initialProduct?: ProductLine }) {
  const t = useTranslations("onboarding");
  const tt = useTranslations("organization.businessTypes");
  const te = useTranslations("errors");
  const locale = useLocale();
  const [state, action] = useActionState(createOrganization.bind(null, locale), idle);
  const [step, setStep] = useState(skipWelcome ? 1 : 0);
  const [name, setName] = useState("");
  const [type, setType] = useState<BusinessType | "">("");
  const [product, setProduct] = useState<ProductLine | "">(initialProduct ?? "");
  const software = product === "software";
  const online = product === "online";
  // Software isn't asked the kind of venue.
  const skips = (index: number) => software && index === TYPE_STEP;
  const go = (direction: 1 | -1) => setStep((s) => (skips(s + direction) ? s + 2 * direction : s + direction));
  const [touched, setTouched] = useState(false);
  const headings = useRef<(HTMLHeadingElement | null)[]>([]);

  useEffect(() => trackClient("onboarding_started"), []);

  // After a failed submit, go back to the first step with an error (adjusted during render, not in an effect).
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    const fields = Object.keys(state.fieldErrors ?? {}) as CreateOrganizationField[];
    if (fields.length > 0) setStep(Math.min(...fields.map((f) => FIELD_STEP[f])));
  }

  // Move focus to the new step's heading so screen readers announce it.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headings.current[step]?.focus();
  }, [step]);

  const stepValid = step === 1 ? product !== "" : step === 2 ? name.trim().length > 0 : step === TYPE_STEP ? type !== "" : true;
  const next = () => {
    setTouched(true);
    if (!stepValid) return;
    setTouched(false);
    go(1);
  };
  const location = software ? "locationSoftware" : online ? "locationOnline" : "location";
  const localError = touched && !stepValid ? "required" : undefined;
  const heading = (index: number, text: string) => (
    <h1
      ref={(el) => {
        headings.current[index] = el;
      }}
      tabIndex={-1}
      className="text-[32px] leading-tight font-extrabold outline-none sm:text-4xl"
    >
      {text}
    </h1>
  );

  return (
    <div className="flex flex-col gap-8">
      <OnboardingProgress
        current={step + 1}
        label={t("progress", { current: formatCount(locale, step + 1), total: formatCount(locale, ONBOARDING_STEPS) })}
      />

      <form action={action} noValidate className="flex flex-col gap-8">
        {state.formError && <FormAlert tone="error">{te(state.formError)}</FormAlert>}

        <section hidden={step !== 0} className="flex flex-col gap-4">
          {heading(0, t("welcome.title"))}
          <p className="text-lg text-muted-foreground">{t("welcome.body")}</p>
          <Button type="button" size="lg" className="self-start" onClick={() => setStep(1)}>
            {t("welcome.start")}
          </Button>
        </section>

        <section hidden={step !== 1} className="flex flex-col gap-6">
          <fieldset className="flex flex-col gap-6">
            <legend className="mb-6 flex flex-col gap-2">
              {heading(1, t("product.title"))}
              <span className="text-muted-foreground">{t("product.hint")}</span>
            </legend>
            <div className="flex flex-col gap-3">
              {PRODUCT_LINES.map((value) => {
                const { Icon, tone } = PRODUCTS[value];
                return (
                  <label
                    key={value}
                    className="flex cursor-pointer items-center gap-4 rounded-tile border border-border bg-white p-4 transition-colors duration-[140ms] ease-[var(--ease-standard)] hover:border-ink-300 has-[:checked]:border-ink has-[:checked]:bg-zest-50 has-[:focus-visible]:shadow-focus"
                  >
                    <input
                      type="radio"
                      name="productLine"
                      value={value}
                      checked={product === value}
                      onChange={() => setProduct(value)}
                      className="sr-only"
                    />
                    <span aria-hidden className={cn("flex size-11 shrink-0 items-center justify-center rounded-tile", tone)}>
                      <Icon strokeWidth={1.75} className="size-5" />
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="font-bold">{t(`product.options.${value}.name`)}</span>
                      <span className="text-sm text-muted-foreground">{t(`product.options.${value}.body`)}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {step === 1 && (localError ?? state.fieldErrors?.productLine) && (
              <p role="alert" className="text-xs font-medium text-ember-700">
                {t("product.required")}
              </p>
            )}
          </fieldset>
        </section>

        <section hidden={step !== 2} className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            {heading(2, software ? t("nameSoftware.title") : t("name.title"))}
            <p className="text-muted-foreground">{software ? t("nameSoftware.hint") : t("name.hint")}</p>
          </div>
          <FormField
            label={t("name.label")}
            name="name"
            autoComplete="organization"
            placeholder={software ? t("nameSoftware.placeholder") : t("name.placeholder")}
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                next();
              }
            }}
            error={step === 2 ? (localError ?? state.fieldErrors?.name) : undefined}
          />
        </section>

        <section hidden={step !== TYPE_STEP} className="flex flex-col gap-6">
          <fieldset className="flex flex-col gap-6">
            <legend className="mb-6 flex flex-col gap-2">
              {heading(TYPE_STEP, t("type.title"))}
              <span className="text-muted-foreground">{t("type.hint")}</span>
            </legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {BUSINESS_TYPES.map((value) => {
                const Icon = ICONS[value];
                return (
                  <label
                    key={value}
                    className="flex cursor-pointer flex-col items-start gap-3 rounded-tile border border-border bg-white p-4 transition-colors duration-[140ms] ease-[var(--ease-standard)] hover:border-ink-300 has-[:checked]:border-ink has-[:checked]:bg-zest-50 has-[:focus-visible]:shadow-focus"
                  >
                    <input
                      type="radio"
                      name="businessType"
                      value={value}
                      checked={type === value}
                      onChange={() => setType(value)}
                      className="sr-only"
                    />
                    <Icon aria-hidden strokeWidth={1.75} className="size-6 text-ink" />
                    <span className="text-sm font-semibold">{tt(value)}</span>
                  </label>
                );
              })}
            </div>
            {step === TYPE_STEP && (localError ?? state.fieldErrors?.businessType) && (
              <p role="alert" className="text-xs font-medium text-ember-700">
                {t("type.required")}
              </p>
            )}
          </fieldset>
        </section>

        <section hidden={step !== 4} className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            {heading(4, t(`${location}.title`))}
            <p className="text-muted-foreground">{t(`${location}.hint`)}</p>
          </div>
          <FormField
            // A new key when the product changes, so the suggested name follows it.
            key={location}
            label={t(`${location}.nameLabel`)}
            name="locationName"
            placeholder={t(`${location}.namePlaceholder`)}
            maxLength={120}
            required
            defaultValue={state.values?.locationName ?? (software ? t("locationSoftware.default") : undefined)}
            error={state.fieldErrors?.locationName}
          />
          {/* Branches have a city; online channels and app touchpoints don't. */}
          <div hidden={software || online}>
          <FormField
            label={t("location.cityLabel")}
            name="locationCity"
            autoComplete="address-level2"
            placeholder={t("location.cityPlaceholder")}
            maxLength={80}
            defaultValue={state.values?.locationCity}
            error={state.fieldErrors?.locationCity}
          />
          </div>
        </section>

        {step > 0 && (
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => go(-1)}
              disabled={skipWelcome && step === 1}
              className={cn(skipWelcome && step === 1 && "invisible")}
            >
              <ChevronLeft aria-hidden strokeWidth={1.75} className="rtl:-scale-x-100" />
              {t("back")}
            </Button>
            {step < STEPS.length - 1 ? (
              <Button type="button" size="lg" onClick={next}>
                {t("next")}
              </Button>
            ) : (
              <SubmitButton>{t("location.submit")}</SubmitButton>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
