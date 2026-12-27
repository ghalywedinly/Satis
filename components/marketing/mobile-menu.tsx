"use client";

import { ArrowLeft, Menu, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link, usePathname } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import { CATEGORIES } from "./products";

/**
 * The marketing header's menu on phones and tablets (below lg), where the links don't fit.
 * A button opens a panel under the header with the products, the page sections, log in and
 * "Book a meeting". Escape, a link, or the button again closes it; the page behind doesn't scroll.
 */
export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const t = useTranslations("home.nav");
  const tProducts = useTranslations("products");
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const pathname = usePathname();

  // A new page closes the menu.
  const [shownFor, setShownFor] = useState(pathname);
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);
  const Icon = open ? X : Menu;

  return (
    <div className="lg:hidden">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? t("closeMenu") : t("menu")}
        onClick={() => setOpen((o) => !o)}
        className="flex size-[42px] items-center justify-center rounded-control text-ink outline-none transition-colors duration-[140ms] hover:bg-ink-50 focus-visible:shadow-focus active:translate-y-px"
      >
        <Icon aria-hidden strokeWidth={1.75} className="size-6" />
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full h-[calc(100dvh-100%)] overflow-y-auto overscroll-contain border-t border-ink-100 bg-white"
      >
        <nav aria-label={t("label")} className="mx-auto flex max-w-[720px] animate-in flex-col gap-6 px-4 pt-5 pb-10 duration-200 fade-in-0 slide-in-from-top-1 sm:px-6">
          <section className="flex flex-col gap-2">
            <h2 className="px-1 text-sm font-bold text-ink-500">{t("products")}</h2>
            <ul className="flex flex-col gap-1">
              {CATEGORIES.map((item) => (
                <li key={item.key}>
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={close}
                    className="flex items-center gap-3 rounded-[14px] p-2.5 outline-none transition-colors duration-[140ms] hover:bg-ink-50 focus-visible:shadow-focus"
                  >
                    <span aria-hidden className={cn("flex size-10 shrink-0 items-center justify-center rounded-tile", item.tone)}>
                      <item.Icon strokeWidth={1.75} className="size-5" />
                    </span>
                    <span className="flex flex-col">
                      <span className="font-bold">{tProducts(`items.${item.key}.name`)}</span>
                      <span className="text-sm text-ink-500">{tProducts(`items.${item.key}.short`)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/products"
              onClick={close}
              className="flex items-center justify-between rounded-[14px] px-3 py-2.5 text-sm font-semibold text-ink underline decoration-zest decoration-2 underline-offset-4 outline-none hover:bg-ink-50 focus-visible:shadow-focus"
            >
              {tProducts("menu.all")}
              <ArrowLeft aria-hidden strokeWidth={1.75} className="size-4 ltr:rotate-180" />
            </Link>
          </section>
          <ul className="flex flex-col border-t border-ink-100 pt-3">
            {links.map((link) => {
              const active = link.href === pathname;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "block rounded-[12px] px-3 py-3 text-lg font-semibold outline-none transition-colors duration-[140ms] hover:bg-ink-50 focus-visible:shadow-focus",
                      active && "underline decoration-zest decoration-2 underline-offset-8",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-col gap-3 border-t border-ink-100 pt-5">
            <Button asChild className="h-12 text-base">
              <Link href="/book" onClick={close}>
                {t("start")}
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-12 text-base">
              <Link href="/login" onClick={close}>
                {t("logIn")}
              </Link>
            </Button>
          </div>
        </nav>
      </div>
    </div>
  );
}
