"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  ClipboardList,
  Copy,
  FlaskConical,
  Flag,
  Inbox,
  LayoutDashboard,
  Link2,
  Mail,
  MousePointerClick,
  Pause,
  Play,
  Sparkles,
  Star,
  Tag,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { SatisMark } from "@/components/brand/satis-mark";
import { formatCount, formatNumber } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";

/** How long each step of a demo takes, and how long the finished screen stays before the next demo. */
const STEP_MS = 1100;
const HOLD_MS = 2600;
const STEPS = 5;
/** An example survey link, in the format the product gives (satis-app.com/s/<code>). */
const EXAMPLE_LINK = "satis-app.com/s/K7Q2M9XA";
const SCENE_MS = STEPS * STEP_MS + HOLD_MS;

type T = ReturnType<typeof useTranslations<"products.softwarePage.demo">>;
type SceneProps = { step: number; t: T; locale: Locale };

const score = (locale: Locale, v: number) => formatNumber(locale, v, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Fades and lifts an element in once the demo reaches `at`. */
const reveal = (step: number, at: number) =>
  cn("transition-[opacity,translate] duration-[320ms] ease-[var(--ease-standard)]", step >= at ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0");

/** A row that grows open once the demo reaches `at`, pushing the rows below it down. */
function Arrive({ step, at, children }: { step: number; at: number; children: ReactNode }) {
  return (
    <div className={cn("grid transition-[grid-template-rows,opacity] duration-[420ms] ease-[var(--ease-standard)]", step >= at ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

const NAV = [
  { key: "dashboard", Icon: LayoutDashboard },
  { key: "surveys", Icon: ClipboardList },
  { key: "feedback", Icon: Inbox },
  { key: "insights", Icon: Sparkles },
  { key: "studies", Icon: FlaskConical },
] as const;

/** The Satis app around a demo: a slim sidebar with the current page highlighted. */
function AppShell({ t, current, children }: { t: T; current: (typeof NAV)[number]["key"]; children: ReactNode }) {
  return (
    <div className="flex h-full">
      <aside className="hidden w-[188px] shrink-0 flex-col gap-1 border-e border-ink-100 bg-white p-4 md:flex">
        <SatisMark className="mb-4 h-7" />
        {NAV.map(({ key, Icon }) => (
          <span
            key={key}
            className={cn("flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-semibold", key === current ? "bg-ultramarine/10 text-ultramarine" : "text-ink-500")}
          >
            <Icon strokeWidth={1.75} className="size-4" />
            {t(`app.${key}`)}
          </span>
        ))}
      </aside>
      <div className="min-w-0 flex-1 bg-ink-50 p-4 sm:p-6">{children}</div>
    </div>
  );
}

function Scale({ locale, selected, size = "md" }: { locale: Locale; selected: number | null; size?: "sm" | "md" }) {
  return (
    <span className="grid grid-cols-11 gap-1">
      {Array.from({ length: 11 }, (_, n) => (
        <span
          key={n}
          className={cn(
            "flex items-center justify-center rounded-[6px] font-semibold tabular-nums transition-colors duration-[140ms]",
            size === "sm" ? "h-6 text-[10px]" : "h-8 text-xs",
            n === selected ? "bg-ultramarine text-white" : "bg-ink-50 text-ink-600",
          )}
        >
          {formatCount(locale, n)}
        </span>
      ))}
    </span>
  );
}

function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-[16px] border border-ink-100 bg-white p-4 sm:p-5", className)}>{children}</div>;
}

/* 1. Build a survey from a template and publish it. */
function BuildScene({ step, t, locale }: SceneProps) {
  const templates = [t("build.nps"), t("build.csat"), t("build.support")];
  return (
    <AppShell t={t} current="surveys">
      <div className="grid h-full gap-4 lg:grid-cols-[200px_minmax(0,1fr)_230px]">
        <Card className="hidden flex-col gap-2 lg:flex">
          <span className="eyebrow mb-1 text-ink-500">{t("build.templates")}</span>
          {templates.map((name, i) => (
            <span
              key={name}
              className={cn(
                "rounded-[10px] border px-3 py-2.5 text-sm font-semibold transition-colors duration-[320ms]",
                i === 0 && step >= 1 ? "border-ultramarine bg-ultramarine/10 text-ultramarine" : "border-ink-100 text-ink-700",
              )}
            >
              {name}
            </span>
          ))}
        </Card>
        <Card className="flex flex-col gap-4">
          <span className="text-sm font-bold text-ink-500">{t("build.nps")}</span>
          <div className={cn("flex flex-col gap-3 rounded-[12px] border border-ink-100 p-4", reveal(step, 2))}>
            <span className="text-sm font-bold">{t("build.q1")}</span>
            <Scale locale={locale} selected={null} />
          </div>
          <div className={cn("flex flex-col gap-2 rounded-[12px] border border-ink-100 p-4", reveal(step, 3))}>
            <span className="text-sm font-bold">{t("build.q2")}</span>
            <span className="h-12 rounded-[10px] border border-ink-100 bg-ink-50 px-3 py-2 text-xs text-ink-400">{t("build.q2hint")}</span>
          </div>
        </Card>
        <Card className="flex flex-col gap-4">
          <span
            className={cn(
              "flex h-11 items-center justify-center gap-2 rounded-[10px] text-sm font-bold transition-[background-color,transform] duration-[140ms]",
              step >= 4 ? "translate-y-px bg-mint text-ink" : "bg-ultramarine text-white",
            )}
          >
            {step >= 4 && <Check strokeWidth={2.25} className="size-4" />}
            {step >= 4 ? t("build.published") : t("build.publish")}
          </span>
          <div className={cn("flex flex-col gap-2.5", reveal(step, 4))}>
            <span className="flex items-center gap-2 text-xs font-semibold text-ink-500">
              <Link2 strokeWidth={1.75} className="size-3.5" />
              {t("build.link")}
            </span>
            <bdi dir="ltr" className="truncate rounded-[10px] bg-ink-50 px-3 py-2 text-start text-xs font-semibold text-ink-700">
              {EXAMPLE_LINK}
            </bdi>
            <span
              className={cn(
                "flex h-9 items-center justify-center gap-2 rounded-[10px] border text-xs font-bold transition-colors duration-[140ms]",
                step >= 5 ? "border-mint bg-mint/10 text-ink" : "border-ink-200 text-ink-700",
              )}
            >
              {step >= 5 ? <Check strokeWidth={2.25} className="size-3.5" /> : <Copy strokeWidth={1.75} className="size-3.5" />}
              {step >= 5 ? t("build.copied") : t("build.copy")}
            </span>
            <span className="text-xs leading-relaxed text-ink-500">{t("build.place")}</span>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

/* 2. What the customer sees inside the software company's own app. */
function AnswerScene({ step, t, locale }: SceneProps) {
  const done = step >= 5;
  return (
    <div className="flex h-full items-center justify-center bg-ink-50 p-4 sm:p-6">
      <div className="relative flex h-[400px] w-[248px] flex-col gap-4 overflow-hidden rounded-[32px] border-2 border-ink bg-white p-4 sm:h-[430px] sm:w-[260px]">
        <span className="h-5 w-1/2 rounded-full bg-ink-100" />
        <div className="grid grid-cols-2 gap-2">
          {["bg-zest", "bg-mint", "bg-ember", "bg-ultramarine"].map((tone) => (
            <span key={tone} className="flex flex-col gap-2 rounded-[12px] border border-ink-100 p-2.5">
              <span className={cn("size-5 rounded-[6px]", tone)} />
              <span className="h-2 w-2/3 rounded-full bg-ink-100" />
            </span>
          ))}
        </div>
        <span className="h-2.5 w-full rounded-full bg-ink-100" />
        <span className="h-2.5 w-3/4 rounded-full bg-ink-100" />
        <span
          className={cn(
            "absolute end-4 bottom-4 inline-flex items-center gap-1.5 rounded-full bg-ultramarine px-3 py-1.5 text-xs font-bold text-white transition-transform duration-[140ms]",
            step >= 1 && "translate-y-px",
          )}
        >
          <MousePointerClick strokeWidth={1.75} className="size-3.5" />
          {t("answer.feedback")}
        </span>
        {/* The survey sheet slides up from the bottom of the screen. */}
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 flex flex-col gap-3 rounded-t-[24px] border-t border-ink-100 bg-white p-4 transition-transform duration-[420ms] ease-[var(--ease-standard)]",
            step >= 1 ? "translate-y-0" : "translate-y-full",
          )}
        >
          {done ? (
            <div className="flex flex-col items-center gap-2 py-6 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-mint text-ink">
                <Check strokeWidth={2.25} className="size-5" />
              </span>
              <span className="text-sm font-bold">{t("answer.thanks")}</span>
              <span className="text-xs text-ink-500">{t("answer.thanksBody")}</span>
            </div>
          ) : (
            <>
              <span className="text-[13px] leading-snug font-bold">{t("answer.q1")}</span>
              <Scale locale={locale} selected={step >= 2 ? 9 : null} size="sm" />
              <span className="flex justify-between text-[10px] font-semibold text-ink-500">
                <span>{t("answer.notLikely")}</span>
                <span>{t("answer.veryLikely")}</span>
              </span>
              <div className={cn("flex flex-col gap-1.5", reveal(step, 3))}>
                <span className="text-[13px] font-bold">{t("answer.q2")}</span>
                <span className="rounded-[10px] border border-ink-100 bg-ink-50 px-3 py-2 text-xs leading-relaxed">{t("answer.comment")}</span>
              </div>
              <span
                className={cn(
                  "flex h-9 items-center justify-center rounded-[10px] bg-ultramarine text-xs font-bold text-white transition-[opacity,transform] duration-[140ms]",
                  step >= 3 ? "opacity-100" : "opacity-40",
                  step >= 4 && "translate-y-px",
                )}
              >
                {t("answer.send")}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* 3. Answers arrive in the Feedback inbox; a low score emails the team. */
function InboxScene({ step, t, locale }: SceneProps) {
  const rows = [
    { at: 2, text: t("inbox.r2"), score: t("inbox.outOf5", { score: formatCount(locale, 2) }), mood: "negative", ago: t("inbox.ago1"), flagged: true },
    { at: 1, text: t("inbox.r1"), score: t("inbox.nps", { score: formatCount(locale, 9) }), mood: "mixed", ago: t("inbox.ago2") },
    { at: 0, text: t("inbox.r3"), score: t("inbox.outOf5", { score: formatCount(locale, 5) }), mood: "positive", ago: t("inbox.ago3") },
  ] as const;
  const mood = {
    positive: { label: t("inbox.positive"), Icon: ThumbsUp, tone: "bg-mint/15 text-ink" },
    negative: { label: t("inbox.negative"), Icon: ThumbsDown, tone: "bg-ember-50 text-ink" },
    mixed: { label: t("inbox.mixed"), Icon: Star, tone: "bg-zest/25 text-ink" },
  };
  return (
    <AppShell t={t} current="feedback">
      <div className="relative flex h-full flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-display text-xl font-extrabold">{t("inbox.title")}</span>
          <span className="text-xs font-semibold text-ink-500">{t("inbox.newest")}</span>
        </div>
        <div className="flex flex-col">
          {rows.map((r) => {
            const m = mood[r.mood];
            return (
              <Arrive key={r.text} step={step} at={r.at}>
                <div
                  className={cn(
                    "mb-2.5 flex flex-col gap-2 rounded-[14px] border bg-white p-3.5 transition-[border-color,box-shadow] duration-[320ms] sm:p-4",
                    "flagged" in r && step >= 4 ? "border-ember ring-3 ring-ember/20" : "border-ink-100",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-extrabold tabular-nums">{r.score}</span>
                    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", m.tone)}>
                      <m.Icon strokeWidth={1.75} className="size-3" />
                      {m.label}
                    </span>
                    {"flagged" in r && (
                      <>
                        <span className="inline-flex items-center gap-1 rounded-full bg-ink-50 px-2 py-0.5 text-[11px] font-semibold text-ink-700">
                          <Tag strokeWidth={1.75} className="size-3" />
                          {t("inbox.tag")}
                        </span>
                        <span className={cn("inline-flex items-center gap-1 rounded-full bg-ember px-2 py-0.5 text-[11px] font-semibold text-ink", reveal(step, 4))}>
                          <Flag strokeWidth={1.75} className="size-3" />
                          {t("inbox.important")}
                        </span>
                      </>
                    )}
                    <span className="ms-auto text-[11px] text-ink-400">{r.ago}</span>
                  </div>
                  <span className="text-sm leading-relaxed font-semibold">{r.text}</span>
                </div>
              </Arrive>
            );
          })}
        </div>
        {/* The unhappy-customer email, as it reaches the team. */}
        <div
          className={cn(
            "absolute end-0 bottom-0 flex w-full max-w-[320px] items-start gap-3 rounded-[16px] border-2 border-ink bg-white p-3.5 shadow-[6px_6px_0_#0B0D12]",
            reveal(step, 3),
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ember text-ink">
            <Mail strokeWidth={1.75} className="size-4" />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-bold">{t("inbox.alertTitle")}</span>
            <span className="text-xs leading-relaxed text-ink-600">{t("inbox.alertBody")}</span>
            <span className="text-[11px] font-semibold text-ink-400">{t("inbox.alertVia")}</span>
          </span>
        </div>
      </div>
    </AppShell>
  );
}

/* 4. The weekly AI summary: topics, complaints and praise, and suggested actions. */
function InsightsScene({ step, t }: SceneProps) {
  const topics = [
    { name: t("insights.t1"), bad: 46, good: 8 },
    { name: t("insights.t2"), bad: 9, good: 61 },
    { name: t("insights.t3"), bad: 12, good: 5 },
  ];
  return (
    <AppShell t={t} current="insights">
      <div className="grid h-full gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Card className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-ultramarine text-white">
              <Sparkles strokeWidth={1.75} className="size-5" />
            </span>
            <span className="flex flex-col">
              <span className="font-display text-lg font-extrabold">{t("insights.title")}</span>
              <span className="text-xs text-ink-500">{t("insights.basedOn")}</span>
            </span>
          </div>
          <p className={cn("rounded-[12px] bg-ink-50 p-3.5 text-sm leading-relaxed font-semibold", reveal(step, 1))}>{t("insights.summary")}</p>
          <div className="flex flex-col gap-2">
            <span className={cn("eyebrow text-ink-500", reveal(step, 3))}>{t("insights.actions")}</span>
            {[t("insights.a1"), t("insights.a2")].map((a, i) => (
              <span key={a} className={cn("flex items-start gap-2.5 text-sm leading-relaxed font-semibold", reveal(step, 3 + i))}>
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-mint text-ink">
                  <Check strokeWidth={2.25} className="size-3" />
                </span>
                {a}
              </span>
            ))}
          </div>
          <span className="mt-auto text-[11px] leading-relaxed text-ink-400">{t("insights.disclaimer")}</span>
        </Card>
        <Card className="flex flex-col gap-4">
          <span className="text-sm font-bold">{t("insights.topics")}</span>
          <span className="flex gap-4 text-[11px] font-semibold text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-ember" />
              {t("insights.complaints")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-mint" />
              {t("insights.praise")}
            </span>
          </span>
          <ul className="flex flex-col gap-4">
            {topics.map((topic) => (
              <li key={topic.name} className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold">{topic.name}</span>
                {[
                  { v: topic.bad, tone: "bg-ember" },
                  { v: topic.good, tone: "bg-mint" },
                ].map((bar) => (
                  <span key={bar.tone} className="h-2.5 overflow-hidden rounded-full bg-ink-50">
                    <span
                      className={cn("block h-full rounded-full transition-[width] duration-[700ms] ease-[var(--ease-standard)]", bar.tone)}
                      style={{ width: step >= 2 ? `${(bar.v / 64) * 100}%` : "0%" }}
                    />
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </AppShell>
  );
}

/* 5. A before-and-after study report. */
function StudyScene({ step, t, locale }: SceneProps) {
  const rows = [
    { q: t("study.q1"), before: 2.9, after: 4.2 },
    { q: t("study.q2"), before: 3.6, after: 4.1 },
    { q: t("study.q3"), before: 3.8, after: 4.3 },
  ];
  return (
    <AppShell t={t} current="studies">
      <Card className="flex h-full flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <span className="flex flex-col">
            <span className="font-display text-lg font-extrabold">{t("study.title")}</span>
            <span className="text-xs text-ink-500">{t("study.subtitle")}</span>
          </span>
          <span className="rounded-full bg-ink-50 px-3 py-1 text-xs font-semibold text-ink-600">{t("study.matched")}</span>
        </div>
        <span className="flex gap-4 text-[11px] font-semibold text-ink-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-ink-300" />
            {t("study.before")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-mint" />
            {t("study.after")}
          </span>
        </span>
        <ul className="flex flex-col gap-4">
          {rows.map((r) => (
            <li key={r.q} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
              <span className="row-span-2 text-sm font-semibold">{r.q}</span>
              {[
                { v: r.before, tone: "bg-ink-300", at: 1 },
                { v: r.after, tone: "bg-mint", at: 2 },
              ].map((bar) => (
                <span key={bar.tone} className="flex items-center gap-2.5">
                  <span className="h-3 flex-1 overflow-hidden rounded-full bg-ink-50">
                    <span
                      className={cn("block h-full rounded-full transition-[width] duration-[700ms] ease-[var(--ease-standard)]", bar.tone)}
                      style={{ width: step >= bar.at ? `${(bar.v / 5) * 100}%` : "0%" }}
                    />
                  </span>
                  <span className={cn("w-7 font-display text-sm font-extrabold tabular-nums", reveal(step, bar.at))}>{score(locale, bar.v)}</span>
                </span>
              ))}
            </li>
          ))}
        </ul>
        <p className={cn("mt-auto flex items-center gap-2.5 rounded-[12px] bg-mint/10 px-4 py-3 text-sm font-bold", reveal(step, 3))}>
          <Check strokeWidth={2.25} className="size-4 shrink-0" />
          {t("study.change")}
        </p>
      </Card>
    </AppShell>
  );
}

const SCENES = [BuildScene, AnswerScene, InboxScene, InsightsScene, StudyScene];

/**
 * Five self-running demos of the real product for software teams, drawn in code with example data.
 * Each plays its steps while on screen, pauses on hover or focus, has a pause button, and shows its
 * finished state with reduced motion (the viewer picks a tab instead).
 */
export function SoftwareDemo() {
  const t = useTranslations("products.softwarePage.demo");
  const locale = useLocale() as Locale;
  const [active, setActive] = useState(0);
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [still, setStill] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setStill(media.matches);
    sync();
    media.addEventListener("change", sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 });
    if (ref.current) observer.observe(ref.current);
    return () => {
      media.removeEventListener("change", sync);
      observer.disconnect();
    };
  }, []);

  const running = visible && !paused && !hovered && !still;

  // Keep the active tab in view when the row scrolls sideways on phones.
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!visible) return;
    const list = tabs.current;
    const tab = list?.children[active];
    if (!list || !tab || list.scrollWidth <= list.clientWidth) return;
    const box = list.getBoundingClientRect();
    const r = tab.getBoundingClientRect();
    const delta = r.right > box.right ? r.right - box.right + 4 : r.left < box.left ? r.left - box.left - 4 : 0;
    if (delta) list.scrollBy({ left: delta, behavior: still ? "auto" : "smooth" });
  }, [active, visible, still]);

  // Advance the active demo one step at a time while it runs.
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setStep((s) => Math.min(s + 1, STEPS)), STEP_MS);
    return () => window.clearInterval(timer);
  }, [running, active]);

  const go = (i: number) => {
    setActive(i);
    setStep(0);
  };
  // Paused by the viewer, on hover, or with reduced motion: show each screen finished rather than empty.
  const shown = still || ((paused || hovered) && step === 0) ? STEPS : step;

  return (
    <div
      ref={ref}
      className="flex flex-col gap-5"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      <div className="flex items-center gap-3">
        <div ref={tabs} role="tablist" aria-label={t("nav")} className="-mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
          {SCENES.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              id={`demo-tab-${i}`}
              aria-selected={i === active}
              aria-controls={`demo-panel-${i}`}
              onClick={() => go(i)}
              className={cn(
                "relative flex min-w-[200px] flex-1 flex-col gap-1 overflow-hidden rounded-[16px] border px-4 pt-3 pb-4 text-start transition-colors duration-[140ms] ease-[var(--ease-standard)]",
                i === active ? "border-white/20 bg-white/10" : "border-white/10 hover:bg-white/5",
              )}
            >
              <span className="flex items-center gap-2 text-[15px] font-bold text-white">
                <span className={cn("flex size-6 items-center justify-center rounded-full font-display text-xs", i === active ? "bg-zest text-ink" : "bg-white/10 text-ink-200")}>
                  {formatCount(locale, i + 1)}
                </span>
                {t(`tabs.${i}.title` as never)}
              </span>
              <span className="text-sm leading-snug text-ink-300">{t(`tabs.${i}.body` as never)}</span>
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10">
                {i === active && (
                  <span
                    key={`${active}-${still}`}
                    onAnimationEnd={() => go((active + 1) % SCENES.length)}
                    className={cn("absolute inset-y-0 start-0 bg-zest", still ? "w-full" : "animate-tour-progress")}
                    style={{ animationPlayState: running ? "running" : "paused", ["--tour-ms" as string]: `${SCENE_MS}ms` }}
                  />
                )}
              </span>
            </button>
          ))}
        </div>
        {!still && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? t("play") : t("pause")}
            className="hidden size-11 shrink-0 items-center justify-center rounded-full border border-white/15 text-white transition-colors duration-[140ms] hover:bg-white/10 sm:flex"
          >
            {paused ? <Play strokeWidth={1.75} className="size-4" /> : <Pause strokeWidth={1.75} className="size-4" />}
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-[20px] bg-white/10 p-1.5 sm:rounded-[24px] sm:p-2">
        <div className="flex items-center gap-2 px-3 pt-1.5 pb-2.5 sm:pt-2 sm:pb-3">
          <span aria-hidden className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-ember" />
            <span className="size-2.5 rounded-full bg-zest" />
            <span className="size-2.5 rounded-full bg-mint" />
          </span>
          <span className="mx-auto flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] whitespace-nowrap text-ink-200 sm:text-xs">
            <span aria-hidden className="size-1.5 animate-pulse-dot rounded-full bg-mint" />
            {t("live")}
          </span>
          <span aria-hidden className="w-[42px]" />
        </div>
        <div className="grid overflow-hidden rounded-[14px] bg-white text-ink sm:rounded-[16px]">
          {SCENES.map((Scene, i) => (
            <div
              key={i}
              id={`demo-panel-${i}`}
              role="tabpanel"
              aria-labelledby={`demo-tab-${i}`}
              aria-hidden={i !== active}
              className={cn(
                "[grid-area:1/1] min-h-[460px] transition-opacity duration-[420ms] ease-[var(--ease-standard)] lg:h-[500px]",
                i === active ? "opacity-100" : "pointer-events-none opacity-0",
              )}
            >
              <Scene step={i === active ? shown : STEPS} t={t} locale={locale} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
