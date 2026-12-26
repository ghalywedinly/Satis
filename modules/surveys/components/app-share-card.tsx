"use client";

import { useOptimistic, useState, useTransition } from "react";
import { ArrowRight, Check, CircleCheck, Copy, ExternalLink, PlugZap } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import type { Locale } from "@/lib/i18n/routing";
import { RuleEditor } from "@/modules/widget/components/rule-editor";
import type { WidgetRule } from "@/modules/widget/rules";
import { setLinkActive } from "../actions";
import type { ShareLink } from "./share-card";

/**
 * Sharing for software businesses: when this touchpoint's survey appears inside the app (set
 * without code; the app installs Satis once), and the plain link for emails and support chats.
 */
export function AppShareCard({
  link,
  rule,
  seenEvents,
  seenDetails,
  canManage,
}: {
  link: ShareLink;
  rule: WidgetRule;
  seenEvents: string[];
  seenDetails: string[];
  canManage: boolean;
}) {
  const t = useTranslations("surveys.shareApp");
  const locale = useLocale() as Locale;
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();
  const [isActive, setOptimisticActive] = useOptimistic(link.isActive);

  return (
    <li className="flex flex-col gap-5 rounded-card border glass p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-sans text-lg font-semibold">{link.locationName}</h3>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-ink"
            checked={isActive}
            disabled={!canManage || pending}
            aria-label={t("toggle", { location: link.locationName })}
            onChange={(e) => {
              const active = e.target.checked;
              startTransition(async () => {
                setOptimisticActive(active);
                await setLinkActive(locale, link.id, active);
              });
            }}
          />
          <span className={isActive ? "text-mint-700" : "text-muted-foreground"}>{isActive ? t("active") : t("inactive")}</span>
        </label>
      </div>

      <RuleEditor linkId={link.id} initial={rule} seenEvents={seenEvents} seenDetails={seenDetails} canManage={canManage} />

      <section className="flex min-w-0 flex-col gap-2 border-t border-border pt-4">
        <h4 className="font-sans text-sm font-semibold">{t("linkTitle")}</h4>
        <p className="text-sm text-muted-foreground">{t("linkHint")}</p>
        <div className="flex flex-wrap items-center gap-2">
          <bdi dir="ltr" className="min-w-0 truncate text-sm">
            {link.url}
          </bdi>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(link.url);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? <Check aria-hidden strokeWidth={1.75} /> : <Copy aria-hidden strokeWidth={1.75} />}
            <span aria-live="polite">{copied ? t("copied") : t("copy")}</span>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <a href={link.url} target="_blank" rel="noopener">
              <ExternalLink aria-hidden strokeWidth={1.75} className="rtl:-scale-x-100" />
              {t("open")}
            </a>
          </Button>
        </div>
      </section>
    </li>
  );
}

/** Above the touchpoints: install Satis once, or a short note that it is connected. */
export function InstallNotice({ connected }: { connected: boolean }) {
  const t = useTranslations("surveys.shareApp");
  if (connected)
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm text-mint-700">
        <CircleCheck aria-hidden strokeWidth={1.75} className="size-4" />
        {t("connected")}
        <Link href="/install" className="font-semibold text-ink underline decoration-zest decoration-2 underline-offset-4 hover:decoration-ink">
          {t("connectedCta")}
        </Link>
      </p>
    );
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-card border border-dashed border-ink-200 bg-white p-5">
      <span className="grid size-10 place-items-center rounded-control bg-zest text-ink">
        <PlugZap aria-hidden strokeWidth={1.75} className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="font-sans text-base font-semibold">{t("installTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("installBody")}</p>
      </div>
      <Button asChild>
        <Link href="/install">
          {t("installCta")}
          <ArrowRight aria-hidden strokeWidth={1.75} className="rtl:-scale-x-100" />
        </Link>
      </Button>
    </section>
  );
}
