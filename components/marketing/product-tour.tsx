"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const SITE = "satis-app.com";

export type TourScreen = {
  key: string;
  number: string;
  title: string;
  body: string;
  callout: string;
  alt: string;
  src: string;
  /** Where the callout points, in percent of the screenshot, measured from the inline start. */
  spot: { x: number; y: number };
};

/**
 * A short, self-running tour of the real product: real screens with sample data, one at a time,
 * each with a callout on the part that matters. It only runs while on screen, pauses on hover or
 * focus, has a pause button, and stays still with reduced motion (the viewer picks a tab instead).
 */
export function ProductTour({ screens, labels }: { screens: TourScreen[]; labels: { nav: string; live: string; pause: string; play: string } }) {
  const [active, setActive] = useState(0);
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
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    if (ref.current) observer.observe(ref.current);
    return () => {
      media.removeEventListener("change", sync);
      observer.disconnect();
    };
  }, []);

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

  const running = visible && !paused && !hovered && !still;
  const next = () => setActive((i) => (i + 1) % screens.length);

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
        <div ref={tabs} role="tablist" aria-label={labels.nav} className="-mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
          {screens.map((s, i) => (
            <button
              key={s.key}
              type="button"
              role="tab"
              id={`tour-tab-${s.key}`}
              aria-selected={i === active}
              aria-controls={`tour-panel-${s.key}`}
              onClick={() => setActive(i)}
              className={cn(
                "relative flex min-w-[220px] flex-1 flex-col gap-1 overflow-hidden rounded-[16px] border px-4 pt-3 pb-4 text-start transition-colors duration-[140ms] ease-[var(--ease-standard)]",
                i === active ? "border-white/20 bg-white/10" : "border-white/10 hover:bg-white/5",
              )}
            >
              <span className="flex items-center gap-2 text-[15px] font-bold text-white">
                <span className={cn("flex size-6 items-center justify-center rounded-full font-display text-xs", i === active ? "bg-zest text-ink" : "bg-white/10 text-ink-200")}>
                  {s.number}
                </span>
                {s.title}
              </span>
              <span className="text-sm leading-snug text-ink-300">{s.body}</span>
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10">
                {i === active && (
                  <span
                    key={`${active}-${still}`}
                    onAnimationEnd={next}
                    className={cn("absolute inset-y-0 start-0 bg-zest", still ? "w-full" : "animate-tour-progress")}
                    style={{ animationPlayState: running ? "running" : "paused" }}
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
            aria-label={paused ? labels.play : labels.pause}
            className="hidden size-11 shrink-0 items-center justify-center rounded-full border border-white/15 text-white transition-colors duration-[140ms] hover:bg-white/10 sm:flex"
          >
            {paused ? <Play strokeWidth={1.75} className="size-4" /> : <Pause strokeWidth={1.75} className="size-4" />}
          </button>
        )}
      </div>

      {/* Browser frame around the real screens. */}
      <div className="overflow-hidden rounded-[20px] bg-white/10 p-1.5 sm:rounded-[24px] sm:p-2">
        <div className="flex items-center gap-2 px-3 pt-1.5 pb-2.5 sm:pt-2 sm:pb-3">
          <span aria-hidden className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-ember" />
            <span className="size-2.5 rounded-full bg-zest" />
            <span className="size-2.5 rounded-full bg-mint" />
          </span>
          <span className="mx-auto flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] whitespace-nowrap text-ink-200 sm:text-xs">
            <span aria-hidden className="size-1.5 animate-pulse-dot rounded-full bg-mint" />
            <bdi dir="ltr">{SITE}</bdi>
            <span aria-hidden>·</span>
            {labels.live}
          </span>
          <span aria-hidden className="w-[42px]" />
        </div>
        <div className="grid overflow-hidden rounded-[14px] bg-white sm:rounded-[16px]">
          {screens.map((s, i) => (
            <div
              key={s.key}
              id={`tour-panel-${s.key}`}
              role="tabpanel"
              aria-labelledby={`tour-tab-${s.key}`}
              aria-hidden={i !== active}
              className={cn(
                "relative [grid-area:1/1] transition-opacity duration-[420ms] ease-[var(--ease-standard)]",
                i === active ? "opacity-100" : "pointer-events-none opacity-0",
              )}
            >
              <div className="overflow-hidden">
                <Image
                  src={s.src}
                  alt={s.alt}
                  width={1920}
                  height={1200}
                  sizes="(min-width: 1240px) 1130px, 100vw"
                  className={cn("h-auto w-full origin-top", i === active && !still && "animate-tour-zoom")}
                  style={{ animationPlayState: running ? "running" : "paused" }}
                />
              </div>
              {/* Callout on the part of the screen that matters. */}
              <span
                aria-hidden
                className={cn("absolute flex -translate-y-1/2 items-center gap-2 transition-[opacity,transform] delay-200 duration-[320ms]", i === active ? "opacity-100" : "opacity-0", s.spot.x > 70 && "flex-row-reverse")}
                style={s.spot.x > 70 ? { insetInlineEnd: `${100 - s.spot.x}%`, top: `${s.spot.y}%` } : { insetInlineStart: `${s.spot.x}%`, top: `${s.spot.y}%` }}
              >
                <span className="relative flex size-4 shrink-0">
                  <span className="absolute inset-0 animate-ping-ring rounded-full bg-ultramarine" />
                  <span className="relative size-4 rounded-full border-[3px] border-white bg-ultramarine" />
                </span>
                <span className="hidden max-w-[240px] rounded-[12px] border-2 border-ink bg-zest px-3 py-2 text-sm leading-snug font-bold text-ink shadow-[4px_4px_0_#0B0D12] sm:block">
                  {s.callout}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
