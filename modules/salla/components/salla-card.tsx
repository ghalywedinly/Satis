import { ShoppingBag } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { FormAlert } from "@/components/forms/form-alert";
import { Card } from "@/components/ui/card";
import { formatCount, formatDate } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/routing";
import { readClaim } from "@/lib/salla/claim";
import { isSallaConfigured, tokenKey } from "@/lib/salla/client";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ClaimStore, DisconnectSalla, SallaSettingsForm } from "./salla-settings";

const RESULTS = ["connected", "taken", "cancelled", "error", "forbidden"] as const;
type Result = (typeof RESULTS)[number];

/** Online businesses on Salla: connect the store, then delivered orders get a rating request on their own. */
export async function SallaCard({
  locale,
  organizationId,
  canManage,
  options,
  result,
  claim,
}: {
  locale: Locale;
  organizationId: string;
  canManage: boolean;
  options: { id: string; label: string }[];
  result?: string;
  claim?: string;
}) {
  const t = await getTranslations({ locale, namespace: "salla" });
  const supabase = await createSupabaseServerClient();
  const { data: connection } = await supabase
    .from("salla_connections")
    .select("merchant_id, store_name, link_id, delay_days, locale, auto_send, show_product_reviews, show_review_popups, store_seal, last_event_at, consent_confirmed_at")
    .eq("organization_id", organizationId)
    .maybeSingle();
  const { count: waiting } = connection
    ? await supabase.from("salla_orders").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("status", "waiting")
    : { count: 0 };
  const configured = isSallaConfigured();
  const key = tokenKey();
  const claimed = claim && key ? readClaim(claim, key) : null;
  const shownResult = RESULTS.includes(result as Result) ? (result as Result) : null;

  return (
    <Card className="gap-5 px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-mint text-ink">
            <ShoppingBag aria-hidden strokeWidth={1.75} className="size-5" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-bold">{t("title")}</h2>
            <p className="max-w-xl text-sm text-muted-foreground">{t("body")}</p>
          </div>
        </div>
        {connection && canManage && <DisconnectSalla storeName={connection.store_name} />}
      </div>

      {shownResult && <FormAlert tone={shownResult === "connected" ? "success" : "error"}>{t(`result.${shownResult}`)}</FormAlert>}

      {connection ? (
        <>
          <dl className="grid gap-3 rounded-control bg-ink-50 p-4 text-sm sm:grid-cols-3">
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">{t("store")}</dt>
              <dd className="font-semibold">
                <bdi>{connection.store_name}</bdi>
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">{t("status")}</dt>
              <dd className="font-semibold">{connection.auto_send ? t("on") : t("off")}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">{t("waiting")}</dt>
              <dd className="font-semibold tabular">{formatCount(locale, waiting ?? 0)}</dd>
            </div>
            <p className="text-xs text-muted-foreground sm:col-span-3">
              {connection.last_event_at
                ? t("lastEvent", { date: formatDate(locale, connection.last_event_at, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) })
                : t("noEvents")}
            </p>
          </dl>
          {canManage ? (
            <SallaSettingsForm
              options={options}
              settings={{ linkId: connection.link_id, delayDays: connection.delay_days, locale: connection.locale as Locale, autoSend: connection.auto_send, showReviews: connection.show_product_reviews, reviewPopups: connection.show_review_popups, storeSeal: connection.store_seal }}
            />
          ) : (
            <p className="text-sm text-muted-foreground">{t("readOnly")}</p>
          )}
        </>
      ) : claimed && canManage ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm">{t("claim.body", { store: claimed.name })}</p>
          <ClaimStore claim={claim!} label={t("claim.button")} />
        </div>
      ) : !configured ? (
        <p className="text-sm text-muted-foreground">{t("notConfigured")}</p>
      ) : canManage ? (
        <ol className="flex flex-col gap-4">
          <li className="text-sm text-muted-foreground">{t("steps")}</li>
          <li>
            <a
              href={`/api/salla/connect?locale=${locale}`}
              className="inline-flex h-11 items-center gap-2 rounded-control bg-ink px-5 text-sm font-semibold text-white outline-none transition-colors duration-[140ms] hover:bg-ink-700 focus-visible:shadow-focus active:translate-y-px"
            >
              <ShoppingBag aria-hidden strokeWidth={1.75} className="size-4" />
              {t("connect")}
            </a>
          </li>
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">{t("readOnly")}</p>
      )}
    </Card>
  );
}
