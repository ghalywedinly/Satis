import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { FinalCta, HowItWorks } from "@/components/marketing/home";
import { ProductFeatures, ProductGrid, ProductHero, ProductMoments } from "@/components/marketing/product-page";
import { RestaurantCalculator } from "@/components/marketing/restaurant-calculator";
import { RestaurantMorning, RestaurantStory } from "@/components/marketing/restaurants-page";
import { ALL_PRODUCTS, CATEGORIES, STORE_TYPES, productBySlug } from "@/components/marketing/products";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { routing } from "@/lib/i18n/routing";
import { resolveLocale } from "@/lib/i18n/server";
import { pageAlternates } from "@/lib/seo";

// Every product page is known ahead of time; unknown slugs are 404s.
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => ALL_PRODUCTS.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/products/[slug]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const item = productBySlug((await params).slug);
  if (!item) return {};
  const t = await getTranslations({ locale, namespace: "products" });
  return {
    title: `${t(`items.${item.key}.name`)} · ${t("metaTitle")}`,
    description: t(`items.${item.key}.body`),
    alternates: pageAlternates(locale, `/products/${item.slug}`),
  };
}

export default async function ProductPage({ params }: PageProps<"/[locale]/products/[slug]">) {
  const locale = await resolveLocale(params);
  const item = productBySlug((await params).slug);
  if (!item) notFound();
  const t = await getTranslations({ locale, namespace: "products" });
  const moments = [0, 1, 2].map((i) => ({
    title: t(`items.${item.key}.moments.${i}.title` as never),
    body: t(`items.${item.key}.moments.${i}.body` as never),
  }));
  const features = [0, 1, 2, 3].map((i) => ({
    title: t(`items.${item.key}.features.${i}.title` as never),
    body: t(`items.${item.key}.features.${i}.body` as never),
  }));
  const isStore = STORE_TYPES.some((s) => s.key === item.key);
  const related = item.key === "stores" ? STORE_TYPES : isStore ? STORE_TYPES.filter((s) => s.key !== item.key) : CATEGORIES.filter((c) => c.key !== item.key);
  const relatedTitle = item.key === "stores" || isStore ? t("industriesTitle") : t("back");
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <SiteHeader />
      <main id="content" className="flex-1">
        <ProductHero
          item={item}
          eyebrow={isStore ? `${t("items.stores.name")} · ${t(`items.${item.key}.name`)}` : t(`items.${item.key}.name`)}
          title={t(`items.${item.key}.title`)}
          body={t(`items.${item.key}.body`)}
        />
        {item.key === "restaurants" ? (
          <>
            <RestaurantStory />
            <ProductMoments item={item} moments={moments} />
            <RestaurantMorning />
            <RestaurantCalculator />
            <ProductFeatures name={t(`items.${item.key}.name`)} features={features} />
          </>
        ) : (
          <>
            <ProductMoments item={item} moments={moments} />
            <ProductFeatures name={t(`items.${item.key}.name`)} features={features} />
            <ProductGrid title={relatedTitle} items={related} />
            <div className="pt-8">
              <HowItWorks />
            </div>
          </>
        )}
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
