import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/card";
import { formatCount, formatDate, formatPercent } from "@/lib/i18n/format";
import { resolveLocale } from "@/lib/i18n/server";
import { requireMembership } from "@/lib/org/context";
import { hasFeature } from "@/lib/org/products";
import { can } from "@/lib/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { isWhatsAppConfigured } from "@/lib/whatsapp/provider";
import { SallaCard } from "@/modules/salla/components/salla-card";
import { SendForm } from "@/modules/whatsapp/components/send-form";
import { whatsappStats } from "@/modules/whatsapp/queries";
import type { WhatsAppStatus } from "@/types/database";

export async function generateMetadata({ params }: PageProps<"/[locale]/whatsapp">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "whatsapp" });
  return { title: t("metaTitle") };
}

export default async function WhatsAppPage({ params, searchParams }: PageProps<"/[locale]/whatsapp">) {
  const locale = await resolveLocale(params);
  const query = await searchParams;
  const { membership } = await requireMembership(locale);
  const organization = membership.organization;
  if (!hasFeature(organization.product_line, "whatsapp")) notFound();
  const canSend = can(membership.role, "whatsapp.send");
  const configured = isWhatsAppConfigured();
  const online = organization.product_line === "online";

  const supabase = await createSupabaseServerClient();
  const [t, { data: links }, { data: surveys }, { data: requests }, stats] = await Promise.all([
    getTranslations({ locale, namespace: "whatsapp" }),
    supabase.from("survey_links").select("id, survey_id, is_active, location:locations(name, archived_at)").eq("organization_id", organization.id),
    supabase.from("surveys").select("id, name, status").eq("organization_id", organization.id),
    supabase
      .from("whatsapp_requests")
      .select("id, link_id, phone_last4, order_ref, status, source, created_at")
      .eq("organization_id", organization.id)
      .order("created_at", { ascending: false })
      .limit(30),
    whatsappStats(organization.id),
  ]);

  const surveyName = new Map((surveys ?? []).map((s) => [s.id, s]));
  const linkLabel = new Map(
    (links ?? []).map((l) => [l.id, t("send.placeOption", { location: l.location?.name ?? "", survey: surveyName.get(l.survey_id)?.name ?? "" })]),
  );
  const options = (links ?? [])
    .filter((l) => l.is_active && l.location && !l.location.archived_at && surveyName.get(l.survey_id)?.status === "published")
    .map((l) => ({ id: l.id, label: linkLabel.get(l.id)! }))
    .sort((a, b) => a.label.localeCompare(b.label, locale));
  const { sent: sentCount, answered: answeredCount } = stats;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex max-w-2xl flex-col gap-1.5">
        <h1 className="text-3xl font-extrabold">{t("title")}</h1>
        <p className="text-muted-foreground">{online ? t("subtitleOnline") : t("subtitle")}</p>
      </div>

      {!configured && (
        <div role="status" className="flex items-start gap-4 rounded-card border border-dashed border-ink-200 glass p-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-zest text-ink">
            <MessageCircle aria-hidden strokeWidth={1.75} className="size-5" />
          </span>
          <div className="flex flex-col gap-1">
            <p className="font-bold">{t("notConfigured.title")}</p>
            <p className="text-sm text-muted-foreground">{t("notConfigured.body")}</p>
          </div>
        </div>
      )}

      <section aria-labelledby="whatsapp-stats" className="flex flex-col gap-3">
        <h2 id="whatsapp-stats" className="text-sm font-semibold text-muted-foreground">
          {t("stats.title")}
        </h2>
        <dl className="grid grid-cols-3 gap-3">
          {[
            { label: t("stats.sent"), value: formatCount(locale, sentCount) },
            { label: t("stats.answered"), value: formatCount(locale, answeredCount) },
            { label: t("stats.rate"), value: sentCount > 0 ? formatPercent(locale, answeredCount / sentCount) : "–" },
          ].map((s) => (
            <div key={s.label} className="flex flex-col gap-1 rounded-card border glass p-4 sm:p-5">
              <dt className="text-sm text-muted-foreground">{s.label}</dt>
              <dd className="font-display text-3xl font-extrabold tabular">{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {hasFeature(organization.product_line, "salla") && (
        <SallaCard
          locale={locale}
          organizationId={organization.id}
          canManage={can(membership.role, "surveys.manage")}
          options={options}
          result={typeof query.salla === "string" ? query.salla : undefined}
          claim={typeof query.claim === "string" ? query.claim : undefined}
        />
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="gap-5 px-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-bold">{t("send.title")}</h2>
            <p className="text-sm text-muted-foreground">{t("send.body")}</p>
          </div>
          {canSend ? <SendForm options={options} disabled={!configured} /> : <p className="text-sm text-muted-foreground">{t("readOnly")}</p>}
        </Card>

        <aside aria-labelledby="whatsapp-preview" className="flex flex-col gap-3">
          <h2 id="whatsapp-preview" className="text-sm font-semibold text-muted-foreground">
            {t("preview.title")}
          </h2>
          <div className="rounded-card bg-ink p-4">
            <div className="flex flex-col gap-3 rounded-[16px] rounded-ss-[4px] bg-white p-4 text-sm">
              <p className="leading-relaxed">{online ? t("preview.greetingOnline", { business: organization.name }) : t("preview.greeting", { business: organization.name })}</p>
              <p className="text-xs text-muted-foreground">{t("preview.stop")}</p>
              <span className="flex items-center justify-center gap-2 border-t border-border pt-3 font-semibold">
                <MessageCircle aria-hidden strokeWidth={1.75} className="size-4" />
                {t("preview.button")}
              </span>
            </div>
          </div>
        </aside>
      </div>

      <section aria-labelledby="whatsapp-recent" className="flex flex-col gap-4">
        <h2 id="whatsapp-recent" className="text-xl font-bold">
          {t("recent.title")}
        </h2>
        {!requests?.length ? (
          <p className="rounded-card border border-dashed border-ink-200 glass p-6 text-muted-foreground">{t("recent.empty")}</p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-card border glass">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5">
                <span className="flex-1 font-semibold whitespace-nowrap sm:w-36 sm:flex-none">
                  {t("recent.ending")}{" "}
                  <bdi dir="ltr" className="tabular">
                    {r.phone_last4}
                  </bdi>
                </span>
                <span className="order-last min-w-0 basis-full truncate text-sm text-muted-foreground sm:order-none sm:flex-1 sm:basis-auto">
                  <bdi>{linkLabel.get(r.link_id)}</bdi>
                  {r.source === "salla" && (
                    <>
                      {" · "}
                      {t("recent.fromSalla")}
                    </>
                  )}
                  {r.order_ref && (
                    <>
                      {" · "}
                      <bdi>{r.order_ref}</bdi>
                    </>
                  )}
                </span>
                <span className="text-sm text-muted-foreground tabular">{formatDate(locale, r.created_at, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
                <StatusPill status={r.status} label={t(`status.${r.status}`)} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const TONE: Record<WhatsAppStatus, { pill: string; dot: string }> = {
  sent: { pill: "bg-ink-50 text-ink-700", dot: "bg-ink-400" },
  delivered: { pill: "bg-zest-50 text-ink", dot: "bg-zest-600" },
  read: { pill: "bg-zest-50 text-ink", dot: "bg-zest-600" },
  answered: { pill: "bg-mint-50 text-mint-700", dot: "bg-mint-500" },
  failed: { pill: "bg-ember-50 text-ember-700", dot: "bg-ember-500" },
};

function StatusPill({ status, label }: { status: WhatsAppStatus; label: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", TONE[status].pill)}>
      <span aria-hidden className={cn("size-1.5 rounded-full", TONE[status].dot)} />
      {label}
    </span>
  );
}
