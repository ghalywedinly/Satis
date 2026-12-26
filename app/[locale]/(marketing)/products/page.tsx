import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FinalCta, HowItWorks } from "@/components/marketing/home";
import { ProductGrid, ProductHero } from "@/components/marketing/product-page";
import { CATEGORIES, STORE_TYPES } from "@/components/marketing/products";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { resolveLocale } from "@/lib/i18n/server";
import { pageAlternates } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/products">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "products" });
  return { title: t("metaTitle"), description: t("metaDescription"), alternates: pageAlternates(locale, "/products") };
}

export default async function ProductsPage({ params }: PageProps<"/[locale]/products">) {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "products" });
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <SiteHeader />
      <main id="content" className="flex-1">
        <ProductHero eyebrow={t("overview.eyebrow")} title={t("overview.title")} body={t("overview.body")} />
        <ProductGrid title={t("overview.eyebrow")} items={CATEGORIES} />
        <ProductGrid title={t("industriesTitle")} items={STORE_TYPES} />
        <div className="pt-8">
          <HowItWorks />
        </div>
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
