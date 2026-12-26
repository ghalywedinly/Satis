"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/routing";
import { setLinkActive } from "../actions";
import type { ShareLink } from "./share-card";

/** Code shown to developers; never translated. */
const installCode = (src: string, code: string) => `<script src="${src}" data-survey="${code}" async></script>`;
const IDENTIFY_CODE = `window.Satis = window.Satis || [];
Satis.push(["identify", {
  user: "u_1842",
  plan: "pro",
  version: "4.2.0"
}]);`;
const OPEN_CODE = `Satis.push(["open"]);`;

function CodeBlock({ code, label }: { code: string; label: string }) {
  const t = useTranslations("surveys.shareApp");
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <pre dir="ltr" aria-label={label} className="overflow-x-auto rounded-control bg-ink px-4 py-3 text-start font-mono text-[13px] leading-relaxed text-white">
        <code>{code}</code>
      </pre>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={async () => {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <Check aria-hidden strokeWidth={1.75} /> : <Copy aria-hidden strokeWidth={1.75} />}
        <span aria-live="polite">{copied ? t("codeCopied") : t("copyCode")}</span>
      </Button>
    </div>
  );
}

/**
 * Sharing for software businesses: the in-app widget code for one touchpoint, how to pass the
 * customer's details, and the plain link for emails and support chats. No QR codes.
 */
export function AppShareCard({ link, widgetSrc, canManage }: { link: ShareLink; widgetSrc: string; canManage: boolean }) {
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
            className="size-4 accent-ultramarine"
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

      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section className="flex min-w-0 flex-col gap-2">
        <h4 className="font-sans text-sm font-semibold">{t("widgetTitle")}</h4>
        <p className="max-w-[70ch] text-sm text-muted-foreground">{t("widgetHint")}</p>
        <CodeBlock code={installCode(widgetSrc, link.code)} label={t("widgetTitle")} />
      </section>

      <section className="flex min-w-0 flex-col gap-2">
        <h4 className="font-sans text-sm font-semibold">{t("linkTitle")}</h4>
        <p className="text-sm text-muted-foreground">{t("linkHint")}</p>
        <bdi dir="ltr" className="truncate text-sm">
          {link.url}
        </bdi>
        <div className="flex flex-wrap gap-2">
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
      </div>
    </li>
  );
}

/** Shown once below the touchpoints: how to pass customer details and open the survey from a menu. */
export function AppSetupGuide() {
  const t = useTranslations("surveys.shareApp");
  return (
    <section className="grid gap-5 rounded-card border border-border bg-ink-50 p-5 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-2">
        <h2 className="font-sans text-base font-semibold">{t("identifyTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("identifyHint")}</p>
        <CodeBlock code={IDENTIFY_CODE} label={t("identifyTitle")} />
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <h2 className="font-sans text-base font-semibold">{t("openTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("openHint")}</p>
        <CodeBlock code={OPEN_CODE} label={t("openTitle")} />
      </div>
    </section>
  );
}
