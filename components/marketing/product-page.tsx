import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import type { ProductItem } from "./products";

const WRAP = "mx-auto w-full max-w-[1240px] px-4 sm:px-6";

/** Hero for a product page: the category or industry, what Satis does there, and the two actions. */
export function ProductHero({ item, eyebrow, title, body }: { item?: ProductItem; eyebrow: string; title: string; body: string }) {
  const t = useTranslations("products");
  const locale = useLocale();
  return (
    <section className="px-3 sm:px-6">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 overflow-hidden rounded-[32px] bg-ink px-6 py-14 text-white sm:rounded-[40px] sm:px-14 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-7">
        <span className="inline-flex items-center gap-2.5 self-start text-sm font-bold text-zest">
          {item && (
            <span aria-hidden className={cn("flex size-9 items-center justify-center rounded-[10px]", item.tone)}>
              <item.Icon strokeWidth={1.75} className="size-[18px]" />
            </span>
          )}
          {eyebrow}
        </span>
        <h1 className="max-w-[20ch] text-[clamp(36px,5vw,56px)] leading-[1.3] font-bold">{title}</h1>
        <p className="max-w-[58ch] text-lg leading-[1.85] text-ink-200">{body}</p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg" className="h-[52px] rounded-[12px] px-6 text-base">
            <Link href="/book">{t("cta")}</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-[52px] rounded-[12px] border-white/30 bg-transparent px-6 text-base text-white hover:bg-white/10 hover:text-white">
            <Link href="/pricing">{t("pricing")}</Link>
          </Button>
        </div>
        </div>
        <div aria-hidden className="relative lg:-me-40">
          <div className="rotate-[-2deg] overflow-hidden rounded-[18px] border-[6px] border-white/10">
            <Image src={`/product/dashboard-${locale}.webp`} alt="" width={1920} height={1200} sizes="(min-width: 1024px) 720px, 100vw" className="h-auto w-full" priority />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Three moments where customers rate this kind of business. */
export function ProductMoments({ moments }: { moments: { title: string; body: string }[] }) {
  const t = useTranslations("products");
  const tones = ["bg-zest", "bg-ember", "bg-mint"];
  return (
    <section className={cn(WRAP, "flex flex-col gap-8 pt-20")}>
      <h2 className="text-[clamp(28px,3.6vw,40px)] leading-snug font-bold">{t("momentsTitle")}</h2>
      <ol className="grid gap-5 md:grid-cols-3">
        {moments.map((m, i) => (
          <li key={m.title} className="flex flex-col gap-3 rounded-card border border-ink-100 p-6">
            <span aria-hidden className={cn("h-1.5 w-12 rounded-full", tones[i % tones.length])} />
            <h3 className="font-sans text-xl font-bold">{m.title}</h3>
            <p className="leading-[1.8] text-ink-500">{m.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** A grid of product links (categories or kinds of store). */
export function ProductGrid({ title, items }: { title: string; items: ProductItem[] }) {
  const t = useTranslations("products");
  return (
    <section className={cn(WRAP, "flex flex-col gap-8 pt-20")}>
      <h2 className="text-[clamp(28px,3.6vw,40px)] leading-snug font-bold">{title}</h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.key}>
            <Link
              href={`/products/${item.slug}`}
              className="group flex h-full flex-col gap-4 rounded-card border border-ink-100 p-6 outline-none transition-colors duration-[140ms] hover:border-ink-300 focus-visible:shadow-focus"
            >
              <span aria-hidden className={cn("flex size-12 items-center justify-center rounded-tile", item.tone)}>
                <item.Icon strokeWidth={1.75} className="size-6" />
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-lg font-bold">{t(`items.${item.key}.name`)}</span>
                <span className="text-ink-500">{t(`items.${item.key}.short`)}</span>
              </span>
              <ArrowLeft aria-hidden strokeWidth={1.75} className="mt-auto size-5 text-ink-400 transition-transform duration-[140ms] group-hover:text-ink ltr:rotate-180 ltr:group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
