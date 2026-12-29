import Image, { getImageProps } from "next/image";
import type { ReactNode } from "react";
import { ArrowLeft, BellRing, ChartColumn, QrCode, Star, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/i18n/format";
import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import type { ProductItem } from "./products";

const WRAP = "mx-auto w-full max-w-[1240px] px-4 sm:px-6";

/** Hero for a product page: the category or industry, what Satis does there, and the two actions. */
export function ProductHero({ item, eyebrow, title, body }: { item?: ProductItem; eyebrow: string; title: string; body: string }) {
  if (item?.art) return <ArtHero item={item} eyebrow={eyebrow} title={title} body={body} />;
  return <ScreenshotHero item={item} eyebrow={eyebrow} title={title} body={body} />;
}

function HeroText({ item, eyebrow, title, body }: { item?: ProductItem; eyebrow: string; title: string; body: string }) {
  const t = useTranslations("products");
  // Heroes with their own phone drawing also get smaller text on phones, so the picture shows sooner.
  const compact = item?.heroMobile;
  return (
    <div className={cn("flex flex-col", compact ? "gap-5 md:gap-7" : "gap-7")}>
      <span className={cn("inline-flex items-center gap-2.5 self-start text-sm font-bold", item?.heroDark ? "text-ink-300" : "text-ink-500")}>
        {item && (
          <span aria-hidden className={cn("flex size-9 items-center justify-center rounded-[10px]", item.tone)}>
            <item.Icon strokeWidth={1.75} className="size-[18px]" />
          </span>
        )}
        {eyebrow}
      </span>
      <h1
        className={cn(
          "max-w-[18ch] leading-[1.25] font-bold text-balance",
          compact ? "text-[30px] md:text-[clamp(36px,5vw,56px)]" : "text-[clamp(36px,5vw,56px)]", item?.heroDark ? "text-white" : "text-ink",
        )}
      >
        {title}
      </h1>
      <p className={cn("max-w-[52ch]", compact ? "text-base leading-[1.75] md:text-lg md:leading-[1.85]" : "text-lg leading-[1.85]", item?.heroDark ? "text-ink-200" : "text-ink-500", item?.heroBody)}>{body}</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild size="lg" className={cn("rounded-[12px] px-6 text-base", compact ? "h-12 md:h-[52px]" : "h-[52px]", item?.heroDark && "bg-zest text-ink hover:bg-zest-500")}>
          <Link href="/book">{t("cta")}</Link>
        </Button>
        <Button
          asChild
          size="lg"
          variant="outline"
          className={cn("rounded-[12px] px-6 text-base", compact ? "h-12 md:h-[52px]" : "h-[52px]", item?.heroDark ? "border-white/30 bg-ink text-white hover:bg-ink-700 hover:text-white" : "bg-white")}
        >
          <Link href="/pricing">{t("pricing")}</Link>
        </Button>
      </div>
    </div>
  );
}

/** Industry hero: the illustration fills the whole section and the text sits on its open side. */
function ArtHero({ item, eyebrow, title, body }: { item: ProductItem; eyebrow: string; title: string; body: string }) {
  const locale = useLocale();
  const arabicArt = item.heroAr && locale === "ar";
  return (
    <section className="px-3 sm:px-6">
      <div
        className={cn(
          "relative isolate mx-auto max-w-[1240px] overflow-hidden rounded-[32px] sm:rounded-[40px] xl:flex xl:min-h-[min(calc(100dvh-96px),700px)] xl:items-center",
          item.heroDark ? "bg-ink" : "bg-ink-50",
        )}
      >
        <div className={cn("w-full px-6 sm:px-14 sm:pt-16 xl:py-20", item.heroMobile ? "pt-9 pb-6" : "pt-12 pb-8")}>
          <div className="xl:max-w-[38%]">
            <HeroText item={item} eyebrow={eyebrow} title={title} body={body} />
          </div>
        </div>
        {item.heroMobile ? (
          <ArtPicture slug={item.slug} arabic={!!arabicArt} />
        ) : (
          <div aria-hidden className="relative aspect-[16/10] w-full xl:absolute xl:inset-0 xl:-z-10 xl:aspect-auto">
            <Image
              src={`/product/scenes/${item.slug}-hero${arabicArt ? "-ar" : ""}.webp`}
              alt=""
              fill
              sizes="(min-width: 1280px) 1240px, 100vw"
              className={cn(
                "object-cover",
                // Images drawn for one direction are flipped in the other, unless an Arabic drawing exists.
                arabicArt ? "object-[22%_50%]" : "object-[78%_50%] rtl:-scale-x-100",
                item.heroCrop ?? (arabicArt ? "xl:object-[42%_50%]" : "xl:object-[58%_50%]"),
              )}
              priority
            />
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Hero art with its own drawing for phones (<slug>-hero-mobile.webp, a closer crop with bigger details): the browser
 * downloads only the one that fits the screen. Below md the phone drawing sits under the text; from xl the wide one
 * fills the section behind it.
 */
function ArtPicture({ slug, arabic }: { slug: string; arabic: boolean }) {
  const suffix = arabic ? "-ar" : "";
  const common = { alt: "", sizes: "(min-width: 1280px) 1240px, 100vw" };
  const {
    props: { srcSet: wide },
  } = getImageProps({ ...common, src: `/product/scenes/${slug}-hero${suffix}.webp`, width: 3344, height: 1882, priority: true });
  const {
    props: { srcSet: phone, ...rest },
  } = getImageProps({ ...common, src: `/product/scenes/${slug}-hero-mobile${suffix}.webp`, width: 2144, height: 1800, priority: true });
  return (
    <div aria-hidden className="relative aspect-[1072/900] w-full md:aspect-[16/10] xl:absolute xl:inset-0 xl:-z-10 xl:aspect-auto">
      <picture>
        <source media="(min-width: 768px)" srcSet={wide} />
        <source srcSet={phone} />
        <img {...rest} alt="" className="absolute inset-0 size-full object-cover" />
      </picture>
    </div>
  );
}

function ScreenshotHero({ item, eyebrow, title, body }: { item?: ProductItem; eyebrow: string; title: string; body: string }) {
  const locale = useLocale();
  return (
    <section className="px-4 pt-10 sm:px-6 sm:pt-16">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
        <HeroText item={item} eyebrow={eyebrow} title={title} body={body} />
        <div aria-hidden className="relative pe-2.5 pb-2.5">
          <div className="rotate-[-2deg] overflow-hidden rounded-[18px] border border-ink-100">
            <Image src={`/product/dashboard-${locale}.webp`} alt="" width={1920} height={1200} sizes="(min-width: 1024px) 720px, 100vw" className="h-auto w-full" priority />
          </div>
        </div>
      </div>
    </section>
  );
}

/** The three moments where customers rate this kind of business, as alternating rows with an illustration each. */
export function ProductMoments({ item, moments, visuals }: { item: ProductItem; moments: { title: string; body: string }[]; visuals?: ReactNode[] }) {
  const t = useTranslations("products");
  const locale = useLocale();
  const tones = ["bg-zest text-ink", "bg-ember text-ink", "bg-mint text-ink"];
  return (
    <section className={cn(WRAP, "flex flex-col gap-12 pt-24 sm:pt-32")}>
      <h2 className="text-[clamp(28px,3.6vw,40px)] leading-snug font-bold">{t("momentsTitle")}</h2>
      <ol className="flex flex-col gap-16 lg:gap-24">
        {moments.map((m, i) => (
          <li key={m.title} className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div aria-hidden className={cn(i % 2 === 1 && "lg:order-last")}>
              {visuals?.[i] ?? (item.art && item.momentArt !== false ? (
                <div className="overflow-hidden rounded-[24px] border border-ink-100 bg-white">
                  <Image src={`/product/scenes/${item.slug}-${i + 1}.webp`} alt="" width={1200} height={900} sizes="(min-width: 1024px) 580px, 100vw" className="h-auto w-full" />
                </div>
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center rounded-[24px] bg-ink-50">
                  <span className={cn("flex size-24 items-center justify-center rounded-[24px]", tones[i % tones.length])}>
                    <item.Icon strokeWidth={1.75} className="size-11" />
                  </span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-4">
              <span className="font-display text-5xl font-extrabold tracking-[-0.05em] text-ink-200">{formatNumber(locale, i + 1, { minimumIntegerDigits: 2 })}</span>
              <h3 className="font-sans text-[clamp(24px,2.6vw,32px)] leading-snug font-bold">{m.title}</h3>
              <p className="max-w-[46ch] text-lg leading-[1.85] text-ink-500">{m.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const FEATURE_ICONS = [
  { Icon: QrCode, tone: "bg-zest text-ink" },
  { Icon: BellRing, tone: "bg-ember text-ink" },
  { Icon: ChartColumn, tone: "bg-mint text-ink" },
  { Icon: Star, tone: "bg-ultramarine text-white" },
];

/** What Satis gives this kind of business: four features, on a light panel. */
export function ProductFeatures({ name, features, icons = FEATURE_ICONS }: { name: string; features: { title: string; body: string }[]; icons?: { Icon: LucideIcon; tone: string }[] }) {
  const t = useTranslations("products");
  return (
    <section className="px-4 pt-24 sm:px-6 sm:pt-32">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-10 rounded-[32px] bg-ink-50 px-6 py-14 sm:rounded-[40px] sm:px-14 sm:py-20">
        <div className="flex flex-col gap-3">
          <span className="eyebrow text-ink-500">{t("featuresEyebrow")}</span>
          <h2 className="max-w-[24ch] text-[clamp(28px,3.6vw,40px)] leading-snug font-bold">{t("featuresTitle", { name })}</h2>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {features.map((f, i) => {
            const { Icon, tone } = icons[i % icons.length];
            return (
              <li key={f.title} className="flex flex-col gap-4 rounded-card border border-ink-100 bg-white p-7">
                <span aria-hidden className={cn("flex size-12 items-center justify-center rounded-tile", tone)}>
                  <Icon strokeWidth={1.75} className="size-6" />
                </span>
                <h3 className="font-sans text-xl font-bold">{f.title}</h3>
                <p className="leading-[1.8] text-ink-500">{f.body}</p>
              </li>
            );
          })}
        </ul>
      </div>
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
