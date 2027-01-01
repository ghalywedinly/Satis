import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { formatCount, formatDate } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/routing";
import { siteUrl } from "@/lib/seo";
import { getProductReviews } from "@/modules/product-reviews/public-data";
import { oneDecimal } from "@/modules/score/definition";

// Read by public/salla.js on Salla stores' product pages: any origin. Cached for one minute at the
// edge, so a busy product page doesn't reach the database for every visitor.
const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
};
const ID = /^[0-9]{1,20}$/;

/** A product's rating and published reviews, already translated and formatted. */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const store = query.get("store") ?? "";
  const product = query.get("product") ?? "";
  const locale: Locale = query.get("lang") === "en" ? "en" : "ar";
  const limit = Math.min(Math.max(Number(query.get("limit")) || 6, 1), 30);
  if (!ID.test(store) || !ID.test(product) || !Number.isSafeInteger(Number(store))) {
    return NextResponse.json({ error: "not_found" }, { status: 404, headers: HEADERS });
  }

  const reviews = await getProductReviews(Number(store), product, limit);
  // The store hasn't turned product reviews on (or isn't connected): the script shows nothing.
  if (!reviews) return NextResponse.json({ error: "off" }, { status: 404, headers: HEADERS });

  const t = await getTranslations({ locale, namespace: "score.product" });
  const count = formatCount(locale, reviews.ratings);
  const score = reviews.score === null ? null : oneDecimal(reviews.score);
  return NextResponse.json(
    {
      lang: locale,
      ratings: reviews.ratings,
      score,
      stars: reviews.score,
      // Shares of ratings with 5, 4, 3, 2 and 1 stars.
      bars: reviews.distribution
        .slice()
        .reverse()
        .map((n) => (reviews.ratings > 0 ? Math.round((n / reviews.ratings) * 100) : 0)),
      url: siteUrl(locale, "/"),
      text: {
        title: t("title"),
        ratings: reviews.ratings === 1 ? t("oneRating") : t("ratings", { count }),
        label: score === null ? t("title") : t("label", { score, count }),
        verified: t("verified"),
        about: t("about"),
        outOf5: t("outOf5"),
        noComments: t("noComments"),
        more: t("more"),
        stars: [5, 4, 3, 2, 1].map((n) => (n === 1 ? t("oneStar") : t("stars", { count: formatCount(locale, n) }))),
        aiLabel: t("aiLabel"),
        aiNote: t("aiNote"),
        likes: t("likes"),
        mentions: t("mentions"),
        prev: t("prev"),
        next: t("next"),
        seal: t("seal"),
      },
      // The AI summary in the page's language, when the product has enough published comments.
      summary: reviews.summary ? reviews.summary[locale] : null,
      reviews: reviews.items.map((r) => ({
        rating: r.rating,
        comment: r.comment,
        name: r.name ?? t("buyer"),
        at: formatDate(locale, r.at, { day: "numeric", month: "short", year: "numeric" }),
      })),
    },
    { headers: HEADERS },
  );
}
