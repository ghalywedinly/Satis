"use client";

import { ArrowLeft, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import { CATEGORIES, type ProductItem } from "./products";

/**
 * "Product" in the marketing header. Hovering (or clicking, or focusing and pressing Enter) opens
 * a panel with the three categories and every kind of store. Escape closes it and returns focus.
 */
export function ProductMenu() {
  const t = useTranslations("products");
  const [open, setOpen] = useState(false);
  const closing = useRef<number | undefined>(undefined);
  const trigger = useRef<HTMLButtonElement>(null);

  const show = () => {
    window.clearTimeout(closing.current);
    setOpen(true);
  };
  const hide = (delay = 160) => {
    window.clearTimeout(closing.current);
    closing.current = window.setTimeout(() => setOpen(false), delay);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => () => window.clearTimeout(closing.current), []);

  const [stores, ...others] = CATEGORIES;
  const close = () => setOpen(false);

  return (
    <div
      onMouseEnter={show}
      onMouseLeave={() => hide()}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hide(0);
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls="product-menu"
        onClick={() => setOpen((o) => !o)}
        className={cn("flex items-center gap-1 rounded-xs outline-none transition-colors hover:text-ink-500 focus-visible:shadow-focus", open && "text-ink-500")}
      >
        {t("menu.label")}
        <ChevronDown aria-hidden strokeWidth={1.75} className={cn("size-4 transition-transform duration-[140ms]", open && "rotate-180")} />
      </button>
      <div
        id="product-menu"
        hidden={!open}
        className="absolute inset-x-4 top-full z-50 mx-auto max-w-[920px] pt-1 whitespace-normal sm:inset-x-6"
      >
        <div className="grid animate-in gap-3 rounded-[24px] border border-ink-100 bg-white p-3 fade-in-0 slide-in-from-top-1 duration-200 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          {/* Stores and every kind of store. */}
          <div className="flex flex-col gap-2 rounded-[18px] bg-ink-50/60 p-3">
            <MenuLink item={stores} t={t} onClick={close} large />
            <ul className="grid grid-cols-2 gap-1">
              {stores.children?.map((item) => (
                <li key={item.key}>
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={close}
                    className="group flex items-center gap-2.5 rounded-[12px] px-2.5 py-2 outline-none transition-colors duration-[140ms] hover:bg-white focus-visible:shadow-focus"
                  >
                    <item.Icon aria-hidden strokeWidth={1.75} className="size-4 shrink-0 text-ink-500 group-hover:text-ink" />
                    <span className="text-sm font-semibold">{t(`items.${item.key}.name`)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2">
            {others.map((item) => (
              <MenuLink key={item.key} item={item} t={t} onClick={close} large />
            ))}
            <Link
              href="/products"
              onClick={close}
              className="mt-auto flex items-center justify-between rounded-[14px] px-4 py-3 text-sm font-semibold text-ink underline decoration-zest decoration-2 underline-offset-4 outline-none transition-colors duration-[140ms] hover:bg-ink-50 focus-visible:shadow-focus"
            >
              {t("menu.all")}
              <ArrowLeft aria-hidden strokeWidth={1.75} className="size-4 ltr:rotate-180" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function MenuLink({ item, t, onClick, large }: { item: ProductItem; t: ReturnType<typeof useTranslations<"products">>; onClick: () => void; large?: boolean }) {
  return (
    <Link
      href={`/products/${item.slug}`}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-[14px] p-2.5 outline-none transition-colors duration-[140ms] hover:bg-ink-50 focus-visible:shadow-focus",
        large && "p-3",
      )}
    >
      <span aria-hidden className={cn("flex size-11 shrink-0 items-center justify-center rounded-tile", item.tone)}>
        <item.Icon strokeWidth={1.75} className="size-5" />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="font-bold">{t(`items.${item.key}.name`)}</span>
        <span className="text-sm text-ink-500">{t(`items.${item.key}.short`)}</span>
      </span>
    </Link>
  );
}
