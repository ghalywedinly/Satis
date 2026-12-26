import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { formatCount, formatDate } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/routing";
import { siteUrl } from "@/lib/seo";
import { oneDecimal, SLUG_PATTERN } from "@/modules/score/definition";
import { getProfile, getReviews } from "@/modules/score/queries";

// Read by public/badge.js on brands' websites: any origin. Cached for one minute at the edge, so
// numbers stay live without every visitor reaching the database.
const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60",
};

/** Review widgets show at most this many approved comments. */
const MAX_REVIEWS = 12;

/** Everything the website badges and widgets show, already translated and formatted. */
export async function GET(request: Request, { params }: RouteContext<"/api/score/[slug]">) {
  const { slug } = await params;
  const query = new URL(request.url).searchParams;
  const locale: Locale = query.get("lang") === "en" ? "en" : "ar";
  if (!SLUG_PATTERN.test(slug) || slug.length > 40) return NextResponse.json({ error: "not_found" }, { status: 404, headers: HEADERS });

  const [profile, reviews] = await Promise.all([
    getProfile(slug),
    query.get("reviews") === "1" ? getReviews(slug, null, MAX_REVIEWS) : Promise.resolve(null),
  ]);
  if (!profile) return NextResponse.json({ error: "not_found" }, { status: 404, headers: HEADERS });

  const t = await getTranslations({ locale, namespace: "score" });
  const score = profile.score === null ? null : oneDecimal(profile.score);
  return NextResponse.json(
    {
      lang: locale,
      name: profile.name,
      url: siteUrl(locale, `/score/${slug}`),
      score,
      stars: profile.score,
      satisfiedCount: formatCount(locale, profile.satisfied),
      ratingsCount: formatCount(locale, profile.ratings),
      // Ratings with 5, 4, 3, 2 and 1 stars, as shares of all ratings (for the score card's bars).
      bars: profile.distribution
        .slice()
        .reverse()
        .map((n) => (profile.ratings > 0 ? Math.round((n / profile.ratings) * 100) : 0)),
      // Kept for badge.js files that browsers still have cached from before the widgets.
      satisfied: t("badge.satisfied", { count: formatCount(locale, profile.satisfied) }),
      verified: t("badge.verified"),
      collecting: t("collecting"),
      label: score === null ? t("badge.collectingLabel", { name: profile.name }) : t("badge.label", { name: profile.name, score }),
      text: {
        satisfied: t("badge.satisfied", { count: formatCount(locale, profile.satisfied) }),
        ratings: t("badge.ratings", { count: formatCount(locale, profile.ratings) }),
        satisfiedLabel: t("badge.satisfiedLabel"),
        ratingsLabel: t("badge.ratingsLabel"),
        verified: t("badge.verified"),
        verifiedReviews: t("badge.verifiedReviews"),
        verifiedReview: t("badge.verifiedReview"),
        live: t("badge.live"),
        outOf5: t("badge.outOf5"),
        seeAll: t("badge.seeAll"),
        collecting: t("collecting"),
        label: score === null ? t("badge.collectingLabel", { name: profile.name }) : t("badge.label", { name: profile.name, score }),
      },
      reviews: reviews?.items.map((r) => ({
        rating: r.rating,
        comment: r.comment,
        name: r.name ?? t("badge.anonymous"),
        at: formatDate(locale, r.at, { day: "numeric", month: "short", year: "numeric" }),
      })),
    },
    { headers: HEADERS },
  );
}
