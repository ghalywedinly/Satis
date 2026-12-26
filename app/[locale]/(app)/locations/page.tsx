import type { Metadata } from "next";
import Form from "next/form";
import { MapPin, Search } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { formatCount, formatDate, formatNumber, formatPercent, intlLocale } from "@/lib/i18n/format";
import { Link } from "@/lib/i18n/navigation";
import type { Locale } from "@/lib/i18n/routing";
import { resolveLocale } from "@/lib/i18n/server";
import { getActiveMembership, requireMembership } from "@/lib/org/context";
import { placesNamespace } from "@/lib/org/products";
import { can } from "@/lib/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { averageRating, relativeChange } from "@/modules/analytics/metrics";
import { parseDashboardFilters, rangeFor } from "@/modules/analytics/period";
import { getAnalytics } from "@/modules/analytics/queries";
import { RestoreLocationButton } from "@/modules/locations/components/location-actions";
import { LocationCard, type LocationCardData, type LocationTone } from "@/modules/locations/components/location-card";
import { LocationDialog } from "@/modules/locations/components/location-dialog";

const SORTS = ["rating", "responses", "name"] as const;

export async function generateMetadata({ params }: PageProps<"/[locale]/locations">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const membership = await getActiveMembership();
  const t = await getTranslations({ locale, namespace: placesNamespace(membership?.organization.product_line ?? "stores") as "locations" });
  return { title: t("metaTitle") };
}

/** "2 hours ago", "yesterday": Western digits in both languages. */
function timeAgo(locale: Locale, iso: string, now: number) {
  const rtf = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" });
  const minutes = Math.round((Date.parse(iso) - now) / 60000);
  if (Math.abs(minutes) < 60) return rtf.format(Math.min(-1, minutes), "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 7) return rtf.format(days, "day");
  return formatDate(locale, iso, { day: "numeric", month: "short" });
}

export default async function LocationsPage({ params, searchParams }: PageProps<"/[locale]/locations">) {
  const locale = await resolveLocale(params);
  const { membership } = await requireMembership(locale);
  // Software businesses see the same page as "Touchpoints" (same keys, different words).
  const t = await getTranslations({ locale, namespace: placesNamespace(membership.organization.product_line) as "locations" });
  const canManage = can(membership.role, "locations.manage");
  const organizationId = membership.organization.id;

  const query = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const sort = SORTS.find((s) => s === first(query.sort)) ?? "rating";
  const search = (first(query.q) ?? "").trim().slice(0, 120);
  const cityParam = (first(query.city) ?? "").trim();

  const supabase = await createSupabaseServerClient();
  const [{ data }, { data: links }, { data: published }] = await Promise.all([
    supabase.from("locations").select("id, name, city, address, archived_at").eq("organization_id", organizationId).order("name"),
    supabase.from("survey_links").select("survey_id, location_id").eq("organization_id", organizationId).eq("is_active", true),
    supabase.from("surveys").select("id").eq("organization_id", organizationId).eq("status", "published").order("updated_at", { ascending: false }),
  ]);
  const locations = data ?? [];
  const active = locations.filter((l) => !l.archived_at);
  const archived = locations.filter((l) => l.archived_at);
  const liveSurveys = new Set((published ?? []).map((s) => s.id));
  const liveLinks = (links ?? []).filter((l) => liveSurveys.has(l.survey_id));

  // The last 30 days for every location, its latest comment, and past totals for archived ones.
  const filters = parseDashboardFilters({});
  const range = rangeFor(filters);
  const [overall, perLocation, latest, pastTotals] = await Promise.all([
    getAnalytics(organizationId, filters, range),
    Promise.all(active.map((l) => getAnalytics(organizationId, { ...filters, location: l.id }, range))),
    Promise.all(
      active.map((l) =>
        supabase
          .from("survey_responses")
          .select("comment_text, csat_score, submitted_at")
          .eq("organization_id", organizationId)
          .eq("location_id", l.id)
          .eq("has_comment", true)
          .order("submitted_at", { ascending: false })
          .limit(1)
          .maybeSingle()
          .then((r) => r.data),
      ),
    ),
    Promise.all(
      archived.map((l) =>
        supabase
          .from("survey_responses")
          .select("id", { count: "exact", head: true })
          .eq("organization_id", organizationId)
          .eq("location_id", l.id)
          .then((r) => r.count ?? 0),
      ),
    ),
  ]);

  const count = (n: number) => formatCount(locale, n);
  const one = (v: number) => formatNumber(locale, v, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const isolate = (text: string) => `\u2066${text}\u2069`;
  const signedPercent = (ratio: number) => isolate(`${ratio > 0 ? "+" : "−"}${formatPercent(locale, Math.abs(ratio), 0)}`);
  const toneOf = (score: number | null): LocationTone => (score === null ? "none" : score >= 4.5 ? "good" : score >= 4 ? "ok" : "low");
  const now = new Date().getTime();

  const rows = active.map((l, i) => {
    const a = perLocation[i]!;
    const score = averageRating(a.totals.csatSum, a.totals.csatCount);
    return { location: l, a, score, latest: latest[i] ?? null };
  });
  const byRating = rows.filter((r) => r.score !== null).sort((x, y) => y.score! - x.score! || y.a.totals.responses - x.a.totals.responses);
  const rankOf = new Map(byRating.map((r, i) => [r.location.id, i + 1]));

  // ───── Summary ─────
  const cities = [...new Set(active.map((l) => l.city?.trim()).filter((c): c is string => !!c))].sort((x, y) => x.localeCompare(y, locale));
  const responsesChange = relativeChange(overall.totals.responses, overall.previous.responses);
  const steady = responsesChange === null || Math.round(responsesChange * 100) === 0;
  const best = byRating[0];
  const worst = byRating.length > 1 ? byRating[byRating.length - 1] : undefined;
  const attention = worst && worst.score! < 4 ? worst : undefined;
  const summary = [
    {
      label: t("list.summary.active"),
      value: count(active.length),
      note: archived.length
        ? t("list.summary.citiesArchived", { count: count(cities.length), archived: count(archived.length) })
        : t("list.summary.cities", { count: count(cities.length) }),
      dot: null,
    },
    {
      label: t("list.summary.responses"),
      value: count(overall.totals.responses),
      note: steady ? t("list.summary.allBranches") : t("list.summary.vsPrevious", { change: signedPercent(responsesChange!) }),
      good: steady ? null : responsesChange! > 0,
      dot: null,
    },
    best
      ? { label: t("list.summary.best"), value: best.location.name, note: t("list.summary.bestNote", { score: one(best.score!) }), dot: "bg-mint", text: true }
      : null,
    attention
      ? { label: t("list.summary.attention"), value: attention.location.name, note: t("list.summary.attentionNote", { score: one(attention.score!) }), dot: "bg-ember", text: true }
      : best
        ? { label: t("list.summary.attention"), value: t("list.summary.none"), note: t("list.summary.noneNote"), dot: null, text: true }
        : null,
  ].filter((s) => s !== null);

  // ───── Cards ─────
  const city = cities.find((c) => c === cityParam) ?? null;
  const shown = rows
    .filter((r) => (!city || r.location.city?.trim() === city) && (!search || r.location.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())))
    .sort((x, y) =>
      sort === "name"
        ? x.location.name.localeCompare(y.location.name, locale)
        : sort === "responses"
          ? y.a.totals.responses - x.a.totals.responses
          : (rankOf.get(x.location.id) ?? Infinity) - (rankOf.get(y.location.id) ?? Infinity),
    );

  const firstLive = (published ?? [])[0]?.id;
  const cards: LocationCardData[] = shown.map(({ location: l, a, score, latest: c }) => {
    const rank = rankOf.get(l.id);
    const tone = toneOf(score);
    const change = relativeChange(a.totals.responses, a.previous.responses);
    const qr = liveLinks.filter((x) => x.location_id === l.id).length;
    return {
      location: { id: l.id, name: l.name, city: l.city, address: l.address },
      rank: rank ? count(rank) : null,
      rankLabel: rank ? t("list.card.rank", { rank: count(rank) }) : null,
      tone,
      statusLabel: t(`list.card.status.${tone}`),
      place: [l.city, l.address].filter(Boolean).join(" · ") || null,
      score,
      scoreLabel: score === null ? "" : one(score),
      responses: t("list.card.responses", { count: count(a.totals.responses) }),
      change: change === null || Math.round(change * 100) === 0 ? null : { text: signedPercent(change), good: change > 0 },
      distribution: [...a.csatDistribution].sort((x, y) => x.score - y.score).map((d) => d.count),
      latest: c?.comment_text
        ? { text: c.comment_text, stars: c.csat_score, meta: t("list.card.latest", { when: timeAgo(locale, c.submitted_at, now) }) }
        : null,
      qrCount: count(qr),
      qrLabel: t("list.card.qrCount", { count: count(qr) }),
      qrHref: firstLive ? `/surveys/${firstLive}/share` : "/surveys",
      commentsLabel: t("list.card.commentsFor", { name: l.name }),
    };
  });

  const cardLabels = {
    score: t("list.card.score"),
    scale: t("list.card.scale"),
    noRatings: t("list.card.noRatings"),
    noComment: t("list.card.noComment"),
    results: t("list.card.results"),
    qr: t("list.card.qr"),
    comments: t("list.card.comments"),
  };

  const hrefWith = (change: { city?: string | null; sort?: (typeof SORTS)[number] }) => {
    const q = new URLSearchParams();
    const c = change.city === undefined ? city : change.city;
    const s = change.sort ?? sort;
    if (c) q.set("city", c);
    if (s !== "rating") q.set("sort", s);
    if (search) q.set("q", search);
    const qs = q.toString();
    return `/locations${qs ? `?${qs}` : ""}` as "/locations";
  };
  const segment = (on: boolean) =>
    cn(
      "flex h-9 items-center gap-2 rounded-[8px] px-3 text-sm outline-none transition-colors duration-[140ms] ease-[var(--ease-standard)] focus-visible:shadow-focus",
      on ? "bg-ink font-semibold text-white" : "text-ink-700 hover:bg-ink-50",
    );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-2xl flex-col gap-1">
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="text-ink-600">{t("subtitle")}</p>
        </div>
        {canManage && <LocationDialog />}
      </div>
      {!canManage && <p className="text-sm text-ink-500">{t("readOnly")}</p>}

      {active.length > 0 && (
        <section aria-label={t("list.summary.label")} className="grid grid-cols-2 overflow-hidden rounded-card border border-ink-100 bg-white lg:grid-cols-4">
          {summary.map((s, i) => (
            <div
              key={s.label}
              className={cn("flex min-w-0 flex-col gap-1.5 border-ink-100 p-5 sm:px-6", i % 2 === 1 && "border-s", i >= 2 && "border-t lg:border-t-0", i === 2 && "lg:border-s")}
            >
              <span className="text-sm text-ink-500">{s.label}</span>
              <span className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "leading-tight font-extrabold tracking-tight",
                    "text" in s ? "line-clamp-2 text-xl break-words sm:text-2xl" : "font-display text-3xl leading-none tabular sm:text-4xl",
                  )}
                >
                  {s.value}
                </span>
                {s.dot && <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", s.dot)} />}
              </span>
              <span
                className={cn(
                  "text-xs",
                  "good" in s && s.good === true ? "font-semibold text-mint-700" : "good" in s && s.good === false ? "font-semibold text-ember-700" : "text-ink-500",
                )}
              >
                {s.note}
              </span>
            </div>
          ))}
        </section>
      )}

      {active.length > 1 && (
        <div className="flex flex-wrap items-center gap-2.5">
          {cities.length > 1 && (
            <nav aria-label={t("list.filters.city")} className="flex flex-wrap gap-0.5 rounded-control border border-ink-100 bg-white p-1">
              {[null, ...cities].map((c) => (
                <Link key={c ?? "all"} href={hrefWith({ city: c })} aria-current={c === city ? "page" : undefined} className={segment(c === city)}>
                  {c ?? t("list.filters.allCities")}
                  <span className={cn("rounded-full px-1.5 text-xs tabular", c === city ? "bg-white/20" : "bg-ink-50")}>
                    {count(c ? active.filter((l) => l.city?.trim() === c).length : active.length)}
                  </span>
                </Link>
              ))}
            </nav>
          )}
          <nav aria-label={t("list.filters.sort")} className="flex flex-wrap gap-0.5 rounded-control border border-ink-100 bg-white p-1">
            {SORTS.map((s) => (
              <Link key={s} href={hrefWith({ sort: s })} aria-current={s === sort ? "page" : undefined} className={segment(s === sort)}>
                {t(`list.filters.sortBy.${s}`)}
              </Link>
            ))}
          </nav>
          <Form action="" replace scroll={false} role="search" className="relative ms-auto flex min-w-56 flex-1 items-center sm:max-w-72">
            {city && <input type="hidden" name="city" value={city} />}
            {sort !== "rating" && <input type="hidden" name="sort" value={sort} />}
            <Search aria-hidden strokeWidth={1.75} className="pointer-events-none absolute start-3 size-4 text-ink-500" />
            <label htmlFor="location-search" className="sr-only">
              {t("list.filters.search")}
            </label>
            <input
              id="location-search"
              type="search"
              name="q"
              defaultValue={search}
              placeholder={t("list.filters.search")}
              className="h-11 w-full rounded-control border border-ink-100 bg-white ps-9 pe-3 text-sm outline-none placeholder:text-ink-500 focus-visible:shadow-focus"
            />
          </Form>
        </div>
      )}

      {active.length === 0 ? (
        <p className="text-ink-600">{t("empty")}</p>
      ) : cards.length === 0 ? (
        <p className="rounded-card border border-ink-100 bg-white p-6 text-ink-600">{t("list.filters.noMatch")}</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {cards.map((c) => (
            <LocationCard key={c.location.id} data={c} labels={cardLabels} canManage={canManage} />
          ))}
        </div>
      )}

      {archived.length > 0 && (
        <details className="rounded-card border border-ink-100 bg-white px-5 sm:px-6">
          <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-control py-4 outline-none focus-visible:shadow-focus">
            <span className="font-semibold">{t("showArchived", { count: count(archived.length) })}</span>
            <span className="text-sm text-ink-500">{t("list.archivedHint")}</span>
          </summary>
          <ul className="flex flex-col">
            {archived.map((l, i) => (
              <li key={l.id} className="flex flex-wrap items-center gap-3.5 border-t border-ink-100 py-3.5">
                <span aria-hidden className="flex size-9 items-center justify-center rounded-control bg-ink-50 text-ink-500">
                  <MapPin strokeWidth={1.75} className="size-4.5" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold">{l.name}</span>
                  <span className="text-xs text-ink-500">
                    {t("list.archivedMeta", { date: formatDate(locale, l.archived_at!, { day: "numeric", month: "long" }), count: count(pastTotals[i] ?? 0) })}
                  </span>
                </span>
                {canManage && <RestoreLocationButton id={l.id} name={l.name} />}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
