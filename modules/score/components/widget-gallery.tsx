"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { Bot, Check, Copy } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

const GROUPS = {
  badges: ["badge", "small", "line", "seal"],
  hero: ["hero", "section"],
  score: ["card", "pill"],
  reviews: ["carousel", "wall", "masonry", "scroll", "spotlight", "summary"],
} as const;

type Style = (typeof GROUPS)[keyof typeof GROUPS][number];
type Lang = "auto" | "ar" | "en";
type Theme = "light" | "dark";
type Size = "small" | "medium" | "large";
type NumberShown = "satisfied" | "ratings" | "none";

const REVIEW_STYLES: Style[] = [...GROUPS.reviews, "pill"];

declare global {
  interface Window {
    SatisScore?: { scan: () => void };
  }
}

/** The code a brand pastes for one widget. Only settings that differ from the defaults are written. */
export function widgetCode(origin: string, slug: string, o: { style: Style; lang: Lang; theme: Theme; size: Size; number: NumberShown }) {
  const attrs = [`data-satis-score="${slug}"`, `data-style="${o.style}"`];
  if (o.lang !== "auto") attrs.push(`data-lang="${o.lang}"`);
  if (o.theme !== "light") attrs.push(`data-theme="${o.theme}"`);
  if (o.size !== "medium") attrs.push(`data-size="${o.size}"`);
  if (o.number !== "satisfied") attrs.push(`data-number="${o.number}"`);
  return `<script src="${origin}/badge.js" async></script>\n<div ${attrs.join(" ")}></div>`;
}

/** Choose a badge or widget, adjust it, see it live with real numbers, and copy its code. */
export function WidgetGallery({ origin, slug, pageUrl }: { origin: string; slug: string; pageUrl: string }) {
  const t = useTranslations("score.settings.widgets");
  const locale = useLocale();
  const [style, setStyle] = useState<Style>("badge");
  const [lang, setLang] = useState<Lang>("auto");
  const [theme, setTheme] = useState<Theme>("light");
  const [size, setSize] = useState<Size>("medium");
  const [number, setNumber] = useState<NumberShown>("satisfied");
  const [copied, setCopied] = useState<"code" | "ai" | null>(null);
  const preview = useRef<HTMLDivElement>(null);
  const options = { style, lang, theme, size, number };
  const code = widgetCode(origin, slug, options);

  // Draw the widget again with the real script whenever a setting changes.
  useEffect(() => {
    const box = preview.current;
    if (!box) return;
    box.textContent = "";
    const host = document.createElement("div");
    host.setAttribute("data-satis-score", slug);
    host.setAttribute("data-style", style);
    host.setAttribute("data-lang", lang === "auto" ? locale : lang);
    host.setAttribute("data-theme", theme);
    host.setAttribute("data-size", size);
    host.setAttribute("data-number", number);
    host.setAttribute("data-refresh", "off");
    host.setAttribute("data-preview", "");
    box.appendChild(host);
    window.SatisScore?.scan();
  }, [slug, style, lang, theme, size, number, locale]);

  async function copy(kind: "code" | "ai") {
    const text = kind === "code" ? code : t("aiPrompt", { where: t(`styles.${style}.where`), code });
    await navigator.clipboard.writeText(text);
    setCopied(kind);
    setTimeout(() => setCopied(null), 2500);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <Script src="/badge.js" strategy="afterInteractive" onReady={() => window.SatisScore?.scan()} />

      <div className="flex flex-col gap-5">
        {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((group) => (
          <fieldset key={group} className="flex flex-col gap-3">
            <legend className="pb-2 text-sm font-semibold text-ink-500">{t(`groups.${group}`)}</legend>
            <div className="grid gap-2">
              {GROUPS[group].map((s) => (
                <label
                  key={s}
                  className={cn(
                    "flex cursor-pointer flex-col gap-0.5 rounded-control border bg-white px-4 py-3 transition-colors duration-[140ms] has-[:focus-visible]:shadow-focus",
                    style === s ? "border-ultramarine bg-ultra-50" : "border-border hover:bg-ink-50",
                  )}
                >
                  <input type="radio" name="widget-style" value={s} checked={style === s} onChange={() => setStyle(s)} className="sr-only" />
                  <span className="flex items-center justify-between gap-2 font-semibold">
                    {t(`styles.${s}.name`)}
                    {style === s && <Check aria-hidden strokeWidth={1.75} className="size-4 text-ultramarine" />}
                  </span>
                  <span className="text-[13px] text-ink-500">{t(`styles.${s}.where`)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col gap-3 rounded-card bg-ink-50 p-4">
          <span className="text-[13px] font-semibold text-ink-500">{t("preview")}</span>
          <div
            aria-label={t("previewTitle")}
            className={cn("flex min-h-64 items-center justify-center overflow-hidden rounded-control p-6", theme === "dark" ? "bg-ink" : "bg-white")}
          >
            <div ref={preview} className="w-full [&>div]:mx-auto [&>div]:max-w-full" />
          </div>
          <span className="text-[13px] text-ink-500">
            {t("opens")} <bdi dir="ltr">{pageUrl.replace(/^https?:\/\//, "")}</bdi>
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
        <Choice legend={t("options.language")} value={lang} onChange={setLang} options={[["auto", t("options.auto")], ["ar", t("options.arabic")], ["en", t("options.english")]]} />
        <Choice legend={t("options.theme")} value={theme} onChange={setTheme} options={[["light", t("options.light")], ["dark", t("options.dark")]]} />
        <Choice legend={t("options.size")} value={size} onChange={setSize} options={[["small", t("options.small")], ["medium", t("options.medium")], ["large", t("options.large")]]} />
        <Choice
          legend={t("options.number")}
          hint={t("options.numberHint")}
          value={number}
          onChange={setNumber}
          options={[["satisfied", t("options.satisfied")], ["ratings", t("options.ratings")], ["none", t("options.none")]]}
        />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">{t("add")}</span>
          <pre dir="ltr" className="overflow-x-auto rounded-control bg-ink p-4 text-start font-mono text-xs leading-relaxed text-ink-100">
            <code>{code}</code>
          </pre>
          <p className="text-[13px] text-ink-500">{t("builders")}</p>
          {REVIEW_STYLES.includes(style) && <p className="text-[13px] text-ink-500">{t("reviewsNote")}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => copy("code")}
            className="inline-flex h-10 items-center gap-2 rounded-control bg-ultramarine px-4 text-sm font-semibold text-white outline-none transition-colors duration-[140ms] hover:bg-ultra-600 focus-visible:shadow-focus active:translate-y-px"
          >
            {copied === "code" ? <Check aria-hidden strokeWidth={1.75} className="size-4" /> : <Copy aria-hidden strokeWidth={1.75} className="size-4" />}
            {copied === "code" ? t("copied") : t("copy")}
          </button>
          <button
            type="button"
            onClick={() => copy("ai")}
            className="inline-flex h-10 items-center gap-2 rounded-control border border-ink-100 bg-white px-4 text-sm font-semibold outline-none transition-colors duration-[140ms] hover:bg-ink-50 focus-visible:shadow-focus active:translate-y-px"
          >
            <Bot aria-hidden strokeWidth={1.75} className="size-4" />
            {t("copyAi")}
          </button>
        </div>
        <span aria-live="polite" className="text-[13px] text-mint-700">
          {copied === "ai" ? t("aiCopied") : ""}
        </span>
      </div>
    </div>
  );
}

function Choice<T extends string>({ legend, hint, value, onChange, options }: { legend: string; hint?: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="pb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, label]) => (
          <label
            key={v}
            className={cn(
              "cursor-pointer rounded-control border px-3 py-1.5 text-sm font-semibold has-[:focus-visible]:shadow-focus",
              value === v ? "border-ultramarine bg-ultra-50 text-ultramarine" : "border-ink-100 hover:bg-ink-50",
            )}
          >
            <input type="radio" name={legend} value={v} checked={value === v} onChange={() => onChange(v)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
      {hint && <p className="text-[13px] text-ink-500">{hint}</p>}
    </fieldset>
  );
}
