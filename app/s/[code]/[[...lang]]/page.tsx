import type { Metadata } from "next";
import { SatisMark } from "@/components/brand/satis-mark";
import { captureServerEvent } from "@/lib/observability/analytics";
import { loadMessages } from "@/locales";
import { getReviewProducts } from "@/modules/product-reviews/public-data";
import { SurveyForm } from "@/modules/surveys/components/survey-form";
import { normalizeParticipantCode } from "@/modules/surveys/definition";
import { getPublicSurvey, resolveSurveyLocale } from "@/modules/surveys/public-data";

/** Query keys that mean something to Satis itself, never stored as customer details. */
const RESERVED = new Set(["p", "embed", "w"]);
const WHATSAPP_TOKEN = /^[A-Za-z0-9]{22}$/;
const DETAIL_KEY = /^[a-z][a-z0-9_]{0,31}$/;
// Details are IDs and attributes, never personal data (the database drops these too).
const PERSONAL_KEY = /(^|_)(email|e_mail|mail|name|phone|mobile|tel)(_|$)/;
const EMAIL = /[^@\s]+@[^@\s]+\.[^@\s]+/;

/**
 * Details about the customer that a software company puts in the link or passes through the widget,
 * for example /s/{code}?plan=pro&version=4.2.0. Up to 10 short values; tracking tags are ignored.
 */
function customerDetails(query: Record<string, string | string[] | undefined>): Record<string, string> | undefined {
  const entries = Object.entries(query)
    .filter(
      ([key, value]) =>
        DETAIL_KEY.test(key) && !PERSONAL_KEY.test(key) && !RESERVED.has(key) && !key.startsWith("utm_") && typeof value === "string" && value.trim() !== "" && !EMAIL.test(value),
    )
    .slice(0, 10)
    .map(([key, value]) => [key, (value as string).trim().slice(0, 120)]);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

export async function generateMetadata({ params }: PageProps<"/s/[code]/[[...lang]]">): Promise<Metadata> {
  const { code } = await params;
  const survey = await getPublicSurvey(code);
  // Survey links are meant for customers on site, not for search engines.
  return { title: survey?.organizationName ?? "Satis", robots: { index: false, follow: false } };
}

export default async function PublicSurveyPage({ params, searchParams }: PageProps<"/s/[code]/[[...lang]]">) {
  const { code, lang } = await params;
  // Researchers can put a participant's code in the link: /s/{code}?p=P-014.
  const query = await searchParams;
  const { p } = query;
  // Opened by the in-app widget: fit its frame and tell it when the customer is done.
  const embedded = query.embed === "1";
  const context = customerDetails(query);
  // Opened from a WhatsApp rating request (?w=...): ties the answer to that message.
  const whatsappToken = typeof query.w === "string" && WHATSAPP_TOKEN.test(query.w) ? query.w : undefined;
  const [survey, products] = await Promise.all([getPublicSurvey(code), whatsappToken ? getReviewProducts(whatsappToken) : Promise.resolve([])]);
  const locale = resolveSurveyLocale(survey, lang);
  const labels = (await loadMessages(locale ?? "ar")).publicSurvey;

  if (!survey || !locale) {
    // Without a live survey we don't know its language: say it in both unless one was requested.
    const languages: ("ar" | "en")[] = lang?.[0] === "en" ? ["en"] : lang?.[0] === "ar" ? ["ar"] : ["ar", "en"];
    const messages = await Promise.all(languages.map(async (l) => ({ locale: l, text: (await loadMessages(l)).publicSurvey })));
    return (
      <main className="mx-auto flex min-h-dvh max-w-[460px] flex-col items-center justify-center gap-8 px-6 text-center">
        <SatisMark tone="zest-ink" className="h-12" />
        {messages.map(({ locale: l, text }, i) => (
          <section key={l} lang={l} dir={l === "ar" ? "rtl" : "ltr"} className="flex flex-col gap-2">
            {i === 0 ? (
              <h1 className="text-2xl font-extrabold">{text.unavailableTitle}</h1>
            ) : (
              <h2 className="text-xl font-extrabold">{text.unavailableTitle}</h2>
            )}
            <p className="text-muted-foreground">{text.unavailableBody}</p>
          </section>
        ))}
      </main>
    );
  }

  const { definition } = survey;
  const other = definition.locales.find((l) => l !== locale);
  const participant = typeof p === "string" ? (normalizeParticipantCode(p) ?? "") : "";
  // Switching language keeps the participant code, the embedded mode and the customer details.
  const keep = new URLSearchParams({
    ...(participant ? { p: participant } : {}),
    ...(embedded ? { embed: "1" } : {}),
    ...(whatsappToken ? { w: whatsappToken } : {}),
    ...context,
  });
  const suffix = keep.size > 0 ? `?${keep}` : "";
  const otherLanguageHref = other ? (other === definition.defaultLocale ? `/s/${code}` : `/s/${code}/${other}`) + suffix : undefined;
  captureServerEvent("survey_started", `link:${survey.linkId}`, { locale, embedded, whatsapp: Boolean(whatsappToken) });

  return (
    <main>
      <SurveyForm
        definition={definition}
        locale={locale}
        organizationName={survey.organizationName}
        locationName={survey.locationName}
        labels={labels}
        mode={{ kind: "live", code, versionId: survey.versionId, context, embedded, whatsappToken }}
        otherLanguageHref={otherLanguageHref}
        study={survey.study}
        initialParticipantCode={participant}
        products={products}
      />
    </main>
  );
}
