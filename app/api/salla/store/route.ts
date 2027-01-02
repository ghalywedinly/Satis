import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { formatCount, formatPercent, intlLocale } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/routing";
import { siteUrl } from "@/lib/seo";
import { getStoreReviews } from "@/modules/product-reviews/public-data";
import { oneDecimal } from "@/modules/score/definition";

// Read by public/salla.js on every page of Salla stores: any origin, cached for a minute at the edge.
const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
};
const ID = /^[0-9]{1,20}$/;
/** The seal waits until enough orders were rated for its numbers to mean something. */
const MIN_ORDERS_FOR_SEAL = 5;

/** "3 days ago", in the page's language with Western digits. */
function ago(locale: Locale, at: string, now: number) {
  const minutes = Math.max(1, Math.round((now - new Date(at).getTime()) / 60_000));
  const format = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" });
  if (minutes < 60) return format.format(-minutes, "minute");
  if (minutes < 60 * 24) return format.format(-Math.round(minutes / 60), "hour");
  return format.format(-Math.round(minutes / (60 * 24)), "day");
}

/** The store's homepage seal and pop-up reviews, already translated and formatted. */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const store = query.get("store") ?? "";
  const locale: Locale = query.get("lang") === "en" ? "en" : "ar";
  if (!ID.test(store) || !Number.isSafeInteger(Number(store))) return NextResponse.json({ error: "not_found" }, { status: 404, headers: HEADERS });

  const data = await getStoreReviews(Number(store));
  if (!data) return NextResponse.json({ error: "off" }, { status: 404, headers: HEADERS });

  const t = await getTranslations({ locale, namespace: "score.store" });
  const score = data.score === null ? null : oneDecimal(data.score);
  const satisfied = formatCount(locale, data.satisfied);
  const now = Date.now();
  return NextResponse.json(
    {
      lang: locale,
      seal: data.orders >= MIN_ORDERS_FOR_SEAL && score !== null ? data.seal : "off",
      score,
      stars: data.score,
      url: siteUrl(locale, "/"),
      text: {
        satisfied: data.satisfied === 1 ? t("oneSatisfied") : t("satisfied", { count: satisfied }),
        satisfiedNumber: satisfied,
        satisfiedLabel: t("satisfiedLabel"),
        ratingLabel: t("ratingLabel"),
        // Every rating comes from a delivered order.
        verifiedNumber: formatPercent(locale, 1, 0),
        verifiedLabel: t("verifiedLabel"),
        outOf5: t("outOf5", { score: score ?? "" }),
        title: t("title"),
        body: t("body"),
        seal: t("seal"),
        buyer: t("buyer"),
        close: t("close"),
        popupLabel: t("popupLabel"),
      },
      popups: data.popups
        ? data.recent.map((r) => ({
            product: r.product,
            image: r.image,
            rating: r.rating,
            name: r.name ?? t("buyer"),
            comment: r.comment.length > 110 ? `${r.comment.slice(0, 108).trimEnd()}…` : r.comment,
            at: ago(locale, r.at, now),
          }))
        : [],
    },
    { headers: HEADERS },
  );
}
