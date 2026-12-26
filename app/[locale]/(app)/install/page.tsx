import type { Metadata } from "next";
import { ArrowRight, Bot, CircleCheck, CircleDashed, RefreshCw } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/i18n/format";
import { Link } from "@/lib/i18n/navigation";
import { resolveLocale } from "@/lib/i18n/server";
import { requireMembership } from "@/lib/org/context";
import { hasFeature } from "@/lib/org/products";
import { can } from "@/lib/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CapSelect } from "@/modules/widget/components/cap-select";
import { CopyBlock } from "@/modules/widget/components/copy-block";
import { guideUrl, IDENTIFY_SNIPPET, installSnippet, TRACK_SNIPPET } from "@/modules/widget/install";

/** The widget counts as connected if it reported in the last week. */
const CONNECTED_WITHIN_MS = 7 * 86400000;

export async function generateMetadata({ params }: PageProps<"/[locale]/install">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "install" });
  return { title: t("metaTitle") };
}

export default async function InstallPage({ params }: PageProps<"/[locale]/install">) {
  const locale = await resolveLocale(params);
  const { membership } = await requireMembership(locale);
  if (!hasFeature(membership.organization.product_line, "inAppWidget")) notFound();
  const supabase = await createSupabaseServerClient();
  const [t, { data: org }] = await Promise.all([
    getTranslations({ locale, namespace: "install" }),
    supabase
      .from("organizations")
      .select("widget_key, widget_cap_days, widget_seen_at, widget_seen_host, widget_seen_events, widget_seen_details")
      .eq("id", membership.organization.id)
      .single(),
  ]);
  if (!org) notFound();

  const seenAt = org.widget_seen_at ? new Date(org.widget_seen_at) : null;
  // eslint-disable-next-line react-hooks/purity -- server component, rendered per request
  const connected = !!seenAt && Date.now() - seenAt.getTime() < CONNECTED_WITHIN_MS;
  const steps = [
    { text: t("manual.step1"), code: installSnippet(org.widget_key) },
    { text: t("manual.step2"), code: IDENTIFY_SNIPPET },
    { text: t("manual.step3"), code: TRACK_SNIPPET },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold">{t("title")}</h1>
        <p className="max-w-[70ch] text-ink-500">{t("subtitle")}</p>
      </div>

      <section
        aria-live="polite"
        className={
          connected
            ? "flex flex-wrap items-center gap-4 rounded-card border border-mint-500 bg-mint-50 p-5"
            : "flex flex-wrap items-center gap-4 rounded-card border border-dashed border-ink-200 bg-white p-5"
        }
      >
        {connected ? (
          <CircleCheck aria-hidden strokeWidth={1.75} className="size-6 text-mint-700" />
        ) : (
          <CircleDashed aria-hidden strokeWidth={1.75} className="size-6 text-ink-500" />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-semibold">{connected ? t("status.connected") : t("status.waiting")}</span>
          <span className="text-sm text-ink-500">
            {connected ? (
              <>
                {org.widget_seen_host && (
                  <>
                    {/* Isolate marks keep the address left to right inside Arabic, like <bdi dir="ltr">. */}
                    {t("status.connectedOn", { host: `\u2066${org.widget_seen_host}\u2069` })}
                    {" · "}
                  </>
                )}
                {t("status.lastSeen", { time: formatDate(locale, seenAt!, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) })}
              </>
            ) : (
              t("status.waitingHint")
            )}
          </span>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/install">
            <RefreshCw aria-hidden strokeWidth={1.75} />
            {t("status.refresh")}
          </Link>
        </Button>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-control bg-zest text-ink">
                  <Bot aria-hidden strokeWidth={1.75} className="size-5" />
                </span>
                <h2 className="text-xl font-bold">{t("ai.title")}</h2>
                <span className="rounded-full bg-ultra-50 px-2.5 py-0.5 text-xs font-semibold text-ultramarine">{t("ai.badge")}</span>
              </div>
              <p className="max-w-[70ch] text-sm text-ink-500">{t("ai.body")}</p>
              <CopyBlock text={t("ai.prompt", { url: guideUrl(org.widget_key) })} copyLabel={t("ai.copy")} copiedLabel={t("ai.copied")} primary code={false} />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-5">
              <h2 className="text-xl font-bold">{t("manual.title")}</h2>
              <ol className="flex flex-col gap-5">
                {steps.map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-white tabular">{i + 1}</span>
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <p className="text-sm">{s.text}</p>
                      <CopyBlock text={s.code} copyLabel={t("manual.copy")} copiedLabel={t("manual.copied")} />
                    </div>
                  </li>
                ))}
              </ol>
              <p className="text-[13px] text-ink-500">{t("manual.gtm")}</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-bold">{t("received.title")}</h2>
                <p className="text-sm text-ink-500">{t("received.body")}</p>
              </div>
              {[
                { label: t("received.events"), names: org.widget_seen_events },
                { label: t("received.details"), names: org.widget_seen_details },
              ].map((g) => (
                <div key={g.label} className="flex flex-col gap-2">
                  <span className="text-sm font-semibold">{g.label}</span>
                  {g.names.length > 0 ? (
                    <ul className="flex flex-wrap gap-1.5">
                      {g.names.map((n) => (
                        <li key={n} className="rounded-full border border-ink-100 bg-white px-2.5 py-0.5 font-mono text-xs">
                          <bdi dir="ltr">{n}</bdi>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-sm text-ink-500">{t("received.none")}</span>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-4">
              <CapSelect initial={org.widget_cap_days} canEdit={can(membership.role, "organization.edit")} />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col items-start gap-3">
              <h2 className="text-xl font-bold">{t("rules.title")}</h2>
              <p className="text-sm text-ink-500">{t("rules.body")}</p>
              <Button asChild>
                <Link href="/surveys">
                  {t("rules.cta")}
                  <ArrowRight aria-hidden strokeWidth={1.75} className="rtl:-scale-x-100" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
