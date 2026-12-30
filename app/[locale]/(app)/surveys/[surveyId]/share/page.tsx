import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { QrReadyArt } from "@/components/brand/moments";
import { resolveLocale } from "@/lib/i18n/server";
import { getActiveMembership, requireMembership } from "@/lib/org/context";
import { hasFeature } from "@/lib/org/products";
import { can } from "@/lib/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AppShareCard, InstallNotice } from "@/modules/surveys/components/app-share-card";
import { CreateMissingLinks } from "@/modules/surveys/components/create-missing-links";
import { ShareCard } from "@/modules/surveys/components/share-card";
import { SurveyHeader } from "@/modules/surveys/components/survey-header";
import { surveyUrl } from "@/modules/surveys/links";
import { getSurvey } from "@/modules/surveys/queries";
import { parseAudience } from "@/modules/widget/rules";

export async function generateMetadata({ params }: PageProps<"/[locale]/surveys/[surveyId]/share">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const membership = await getActiveMembership();
  const t = await getTranslations({ locale, namespace: membership?.organization.product_line === "software" ? "surveys.shareApp" : "surveys.share" });
  return { title: t("title") };
}

export default async function SurveySharePage({ params }: PageProps<"/[locale]/surveys/[surveyId]/share">) {
  const locale = await resolveLocale(params);
  const { surveyId } = await params;
  const { membership } = await requireMembership(locale);
  const survey = await getSurvey(membership.organization.id, surveyId);
  if (!survey) notFound();
  // Software businesses share an in-app widget; Stores and Online share QR codes.
  const inApp = hasFeature(membership.organization.product_line, "inAppWidget");
  const t = await getTranslations({ locale, namespace: inApp ? "surveys.shareApp" : "surveys.share" });
  const canManage = can(membership.role, "surveys.manage");
  const tReady = await getTranslations({ locale, namespace: "surveys.share.ready" });

  const supabase = await createSupabaseServerClient();
  const [{ data: links }, { data: locations }, { data: org }] = await Promise.all([
    supabase
      .from("survey_links")
      .select(
        "id, public_code, is_active, widget_trigger, widget_delay, widget_event, widget_audience, widget_page, widget_repeat_days, widget_sample, location:locations(id, name, archived_at)",
      )
      .eq("survey_id", survey.id),
    supabase.from("locations").select("id, name").eq("organization_id", membership.organization.id).is("archived_at", null).order("name"),
    inApp
      ? supabase.from("organizations").select("widget_seen_at, widget_seen_events, widget_seen_details").eq("id", membership.organization.id).single()
      : Promise.resolve({ data: null }),
  ]);
  const visible = (links ?? []).filter((l) => l.location && !l.location.archived_at);
  const linked = new Set(visible.map((l) => l.location!.id));
  const missing = (locations ?? []).filter((l) => !linked.has(l.id));

  return (
    <div className="flex flex-col gap-6">
      <SurveyHeader locale={locale} survey={survey} active="share" canManage={canManage} inApp={inApp} />
      {survey.current_version_id === null ? (
        <p className="text-muted-foreground">{t("notPublished")}</p>
      ) : (
        <>
          {!inApp && visible.length > 0 ? (
            <section className="flex flex-col gap-4 rounded-card border border-border bg-white p-4 sm:flex-row sm:items-center sm:p-5">
              <QrReadyArt className="w-full max-w-56 shrink-0 rounded-[14px] sm:w-48" />
              <div className="flex max-w-xl flex-col gap-1.5">
                <h2 className="font-sans text-lg font-semibold">{tReady("title")}</h2>
                <p className="text-muted-foreground">{tReady("body")}</p>
                <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
              </div>
            </section>
          ) : (
            <p className="max-w-2xl text-muted-foreground">{t("subtitle")}</p>
          )}
          {inApp && <InstallNotice connected={!!org?.widget_seen_at} />}
          <ul className="flex flex-col gap-4">
            {visible
              .sort((a, b) => a.location!.name.localeCompare(b.location!.name))
              .map((link) => {
                const data = { id: link.id, code: link.public_code, url: surveyUrl(link.public_code), locationName: link.location!.name, isActive: link.is_active };
                return inApp ? (
                  <AppShareCard
                    key={link.id}
                    link={data}
                    canManage={canManage}
                    seenEvents={org?.widget_seen_events ?? []}
                    seenDetails={org?.widget_seen_details ?? []}
                    rule={{
                      trigger: link.widget_trigger,
                      delay: link.widget_delay,
                      event: link.widget_event,
                      audience: parseAudience(link.widget_audience),
                      page: link.widget_page,
                      repeatDays: link.widget_repeat_days,
                      sample: link.widget_sample,
                    }}
                  />
                ) : (
                  <ShareCard key={link.id} surveyId={survey.id} canManage={canManage} link={data} />
                );
              })}
          </ul>
          {missing.length > 0 && canManage && (
            <section className="flex flex-col items-start gap-3 rounded-card border border-dashed border-ink-200 p-5">
              <h2 className="font-sans text-base font-semibold">{t("missingTitle")}</h2>
              <p className="text-sm text-muted-foreground">{missing.map((l) => l.name).join(" · ")}</p>
              <CreateMissingLinks surveyId={survey.id} inApp={inApp} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
