"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type CaseSlide = { key: string; name: string; tone: string; content: React.ReactNode };

/**
 * Worked examples as a scroll-driven slideshow. On screens wide and tall enough (the `pin`
 * variant) the section pins to the viewport and each stretch of scrolling brings in the next
 * example; the rail shows where you are and jumps to any example. Elsewhere, and before script
 * runs, the examples are a swipeable row. Reduced motion turns the transitions off (globals.css).
 */
export function CaseSlideshow({
  slides,
  header,
  numbers,
  navLabel,
}: {
  slides: CaseSlide[];
  header: React.ReactNode;
  /** Formatted slide numbers, one per slide, then the total. */
  numbers: string[];
  navLabel: string;
}) {
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const steps = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const el of steps.current) if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [ready]);

  const go = (i: number) => steps.current[i]?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className={cn("relative", ready && "pin:h-[calc(var(--n)*85dvh+15dvh)]")} style={{ "--n": slides.length } as React.CSSProperties}>
      {ready && (
        <div aria-hidden className="pointer-events-none absolute inset-0 hidden flex-col pin:flex">
          {slides.map((s, i) => (
            <div
              key={s.key}
              data-step={i}
              ref={(el) => {
                steps.current[i] = el;
              }}
              className="h-[85dvh] shrink-0"
            />
          ))}
        </div>
      )}
      <div className={cn("flex flex-col gap-8", ready && "pin:sticky pin:top-0 pin:h-[100dvh] pin:justify-center pin:pt-24 pin:pb-8")}>
        {header}
        <div className={cn("grid gap-6", ready && "pin:grid-cols-[200px_minmax(0,1fr)] pin:gap-10")}>
          <nav aria-label={navLabel} className={cn("hidden flex-col gap-6", ready && "pin:flex")}>
            <span aria-hidden className="flex items-baseline gap-2 font-display font-extrabold tracking-tight tabular">
              <span className="text-[64px] leading-none">{numbers[active]}</span>
              <span className="text-xl text-ink-300">/ {numbers[slides.length]}</span>
            </span>
            <ol className="flex flex-col gap-1">
              {slides.map((s, i) => (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-current={i === active ? "step" : undefined}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-control py-2 text-start text-sm leading-snug font-semibold transition-colors duration-[140ms] ease-[var(--ease-standard)]",
                      i === active ? "text-ink" : "text-ink-400 hover:text-ink-700",
                    )}
                  >
                    <span aria-hidden className="relative h-11 w-1 shrink-0 overflow-hidden rounded-full bg-ink-50">
                      <span
                        className={cn(
                          "absolute inset-x-0 top-0 rounded-full transition-[height] duration-[320ms] ease-[var(--ease-standard)]",
                          s.tone,
                          i <= active ? "h-full" : "h-0",
                        )}
                      />
                    </span>
                    {s.name}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          {/* All slides share one grid cell when pinned, so the stage is as tall as the tallest. */}
          <ul
            className={cn(
              "-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:-mx-6 sm:px-6",
              ready && "pin:mx-0 pin:grid pin:snap-none pin:overflow-visible pin:px-0 pin:pb-0",
            )}
          >
            {slides.map((s, i) => (
              <li
                key={s.key}
                className={cn(
                  "w-[88%] shrink-0 snap-center sm:w-[78%]",
                  ready && "pin:w-auto pin:transition-[opacity,transform] pin:duration-[560ms] pin:ease-[var(--ease-entrance)] pin:[grid-area:1/1]",
                  ready &&
                    (i === active
                      ? "pin:opacity-100"
                      : i < active
                        ? "pin:pointer-events-none pin:-translate-y-6 pin:scale-[0.97] pin:opacity-0"
                        : "pin:pointer-events-none pin:translate-y-10 pin:opacity-0"),
                )}
              >
                {s.content}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
