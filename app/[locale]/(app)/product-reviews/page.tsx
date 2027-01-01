import type { Metadata } from "next";
import { Eye, EyeOff, Package, PlugZap } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { StarBlocks } from "@/components/brand/star-blocks";
import { Button } from "@/components/ui/button";
import { formatCount, formatDate } from "@/lib/i18n/format";
import { Link } from "@/lib/i18n/navigation";
import { resolveLocale } from "@/lib/i18n/server";
import { captureServerEvent } from "@/lib/observability/analytics";
import { requireMembership } from "@/lib/org/context";
import { hasFeature } from "@/lib/org/products";
import { cn } from "@/lib/utils";
import { getProductReviewsOverview } from "@/modules/product-reviews/queries";
import { oneDecimal } from "@/modules/score/definition";

/** A product needs attention below this average, once it has a few ratings. */
const ATTENTION_BELOW = 3.5;
const TOP_FROM = 4.5;
const MIN_FOR_LABEL = 3;

export async function generateMetadata({ params }: PageProps<"/[locale]/product-reviews">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "productReviews" });
  return { title: t("metaTitle") };
}

function ProductImage({ src }: { src: string | null }) {
  return src ? (
    // Pictures come from the store's Salla CDN, at any size.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={40} height={40} className="size-10 shrink-0 rounded-control border border-border object-cover" />
  ) : (
    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-control bg-ink-50 text-ink-400">
      <Package strokeWidth={1.75} className="size-4" />
    </span>
  );
}

export default async function ProductReviewsPage({ params }: PageProps<"/[locale]/product-reviews">) {
  const locale = await resolveLocale(params);
  const { user, membership } = await requireMembership(locale);
  const organization = membership.organization;
  if (!hasFeature(organization.product_line, "productReviews")) notFound();

  const [t, overview] = await Promise.all([getTranslations({ locale, namespace: "productReviews" }), getProductReviewsOverview(organization.id)]);
  captureServerEvent("product_reviews_viewed", user.id, { organization_id: organization.id });

  return (
    <div className="flex flex-col gap-8">
      <div className="flex max-w-2xl flex-col gap-1.5">
        <h1 className="text-3xl font-extrabold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      {!overview.connected ? (
        <div className="flex flex-col items-start gap-4 rounded-card border border-dashed border-ink-200 glass p-6">
          <span className="flex size-11 items-center justify-center rounded-[14px] bg-zest text-ink">
            <PlugZap aria-hidden strokeWidth={1.75} className="size-5" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-bold">{t("connect.title")}</h2>
            <p className="text-sm text-muted-foreground">{t("connect.body")}</p>
          </div>
          <Button asChild>
            <Link href="/whatsapp">{t("connect.button")}</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card border glass px-5 py-4">
            <span className={cn("flex items-center gap-2 text-sm font-semibold", overview.shown ? "text-mint-700" : "text-muted-foreground")}>
              {overview.shown ? <Eye aria-hidden strokeWidth={1.75} className="size-4" /> : <EyeOff aria-hidden strokeWidth={1.75} className="size-4" />}
              {overview.shown ? t("shown.on") : t("shown.off")}
            </span>
            <Link
              href="/whatsapp"
              className="ms-auto text-sm font-semibold underline decoration-zest decoration-2 underline-offset-4 outline-none focus-visible:shadow-focus"
            >
              {t("shown.manage")}
            </Link>
          </div>

          <section aria-labelledby="product-stats" className="flex flex-col gap-3">
            <h2 id="product-stats" className="text-sm font-semibold text-muted-foreground">
              {t("stats.title")}
            </h2>
            <dl className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1 rounded-card border glass p-4 sm:p-5">
                <dt className="text-sm text-muted-foreground">{t("stats.ratings")}</dt>
                <dd className="font-display text-3xl font-extrabold tabular">{formatCount(locale, overview.ratings)}</dd>
              </div>
              <div className="flex flex-col gap-1 rounded-card border glass p-4 sm:p-5">
                <dt className="text-sm text-muted-foreground">{t("stats.average")}</dt>
                <dd className="flex flex-wrap items-center gap-3">
                  <span className="font-display text-3xl font-extrabold tabular">{overview.average === null ? "–" : oneDecimal(overview.average)}</span>
                  {overview.average !== null && <StarBlocks score={overview.average} size="sm" className="hidden sm:flex" />}
                </dd>
              </div>
              <div className="flex flex-col gap-1 rounded-card border glass p-4 sm:p-5">
                <dt className="text-sm text-muted-foreground">{t("stats.published")}</dt>
                <dd className="font-display text-3xl font-extrabold tabular">{formatCount(locale, overview.published)}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="product-list" className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 id="product-list" className="text-xl font-bold">
                {t("products.title")}
              </h2>
              <p className="text-sm text-muted-foreground">{t("products.subtitle")}</p>
            </div>
            {overview.products.length === 0 ? (
              <p className="rounded-card border border-dashed border-ink-200 glass p-6 text-muted-foreground">{t("products.empty")}</p>
            ) : (
              <div className="overflow-x-auto rounded-card border glass">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="text-start text-xs text-muted-foreground">
                      <th className="px-5 pt-4 pb-3 text-start font-semibold">{t("products.product")}</th>
                      <th className="px-3 pt-4 pb-3 text-start font-semibold">{t("products.rating")}</th>
                      <th className="px-3 pt-4 pb-3 text-start font-semibold">{t("products.ratings")}</th>
                      <th className="px-5 pt-4 pb-3 text-start font-semibold">{t("products.comments")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.products.map((p) => {
                      const attention = p.ratings >= MIN_FOR_LABEL && p.score < ATTENTION_BELOW;
                      const top = p.ratings >= MIN_FOR_LABEL && p.score >= TOP_FROM;
                      return (
                        <tr key={p.product} className="border-t border-border">
                          <td className="px-5 py-3">
                            <span className="flex items-center gap-3">
                              <ProductImage src={p.image} />
                              <span className="flex flex-col gap-1">
                                <span className="font-semibold">{p.name}</span>
                                {(attention || top) && (
                                  <span
                                    className={cn(
                                      "w-fit rounded-[6px] px-2 py-0.5 text-xs font-semibold",
                                      attention ? "bg-ember-50 text-ember-700" : "bg-mint-50 text-mint-700",
                                    )}
                                  >
                                    {attention ? t("products.attention") : t("products.top")}
                                  </span>
                                )}
                              </span>
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <span className="flex items-center gap-2" aria-label={t("ratingLabel", { score: oneDecimal(p.score) })}>
                              <span className="font-display text-xl font-extrabold tabular">{oneDecimal(p.score)}</span>
                              <StarBlocks score={p.score} size="sm" />
                            </span>
                          </td>
                          <td className="px-3 py-3 font-display text-base font-extrabold tabular">{formatCount(locale, p.ratings)}</td>
                          <td className="px-5 py-3 tabular">{formatCount(locale, p.comments)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="product-recent" className="flex flex-col gap-4">
            <h2 id="product-recent" className="text-xl font-bold">
              {t("recent.title")}
            </h2>
            {overview.recent.length === 0 ? (
              <p className="rounded-card border border-dashed border-ink-200 glass p-6 text-muted-foreground">{t("recent.empty")}</p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-card border glass">
                {overview.recent.map((r) => (
                  <li key={r.id} className="flex flex-col gap-2 px-5 py-4">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span aria-label={t("ratingLabel", { score: oneDecimal(r.rating) })}>
                        <StarBlocks score={r.rating} size="sm" />
                      </span>
                      <span className="font-semibold text-foreground">{r.product}</span>
                      {r.orderRef && (
                        <span>
                          {t("recent.order")} <bdi dir="ltr">{`#${r.orderRef}`}</bdi>
                        </span>
                      )}
                      <span>{formatDate(locale, r.at)}</span>
                      <span
                        className={cn(
                          "ms-auto rounded-[6px] px-2 py-0.5 font-semibold",
                          r.published ? "bg-zest text-ink" : "bg-ink-50 text-ink-500",
                        )}
                      >
                        {r.published ? t("recent.published") : t("recent.private")}
                      </span>
                    </div>
                    {r.comment && (
                      <p dir="auto" className="text-[15px] leading-relaxed">
                        {r.comment}
                      </p>
                    )}
                    <span className="text-xs text-muted-foreground">{r.name ?? t("recent.buyer")}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
