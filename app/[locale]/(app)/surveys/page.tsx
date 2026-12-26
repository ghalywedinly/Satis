import type { Metadata } from "next";
import Form from "next/form";
import { Search } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { formatCount, formatDate, formatNumber, formatPercent } from "@/lib/i18n/format";
import { Link } from "@/lib/i18n/navigation";
import { resolveLocale } from "@/lib/i18n/server";
import { requireMembership } from "@/lib/org/context";
import { can } from "@/lib/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { averageRating, relativeChange } from "@/modules/analytics/metrics";
import { parseDashboardFilters, rangeFor } from "@/modules/analytics/period";
import { getAnalytics, type Analytics } from "@/modules/analytics/queries";
import { CreateSurveyButton } from "@/modules/surveys/components/create-survey-button";
import { SurveyCard, type SurveyCardData } from "@/modules/surveys/components/survey-card";
import { TemplateCard } from "@/modules/surveys/components/template-card";
import { DEFAULT_THEME, publishIssues, templatesFor, textIn, type Question } from "@/modules/surveys/definition";
import { buildTemplateDraft } from "@/modules/surveys/template";
import type { SurveyStatus } from "@/types/database";

const STATUSES = ["published", "draft", "paused"] as const satisfies SurveyStatus[];

export async function generateMetadata({ params }: PageProps<"/[locale]/surveys">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "surveys" });
  return { title: t("metaTitle") };
}

export default async function SurveysPage({ params, searchParams }: PageProps<"/[locale]/surveys">) {
  const locale = await resolveLocale(params);
  const { membership } = await requireMembership(locale);
  const t = await getTranslations({ locale, namespace: "surveys" });
  const canManage = can(membership.role, "surveys.manage");
  const organizationId = membership.organization.id;
  // Software businesses collect inside their app at touchpoints, not with QR codes at branches.
  const inApp = membership.organization.product_line === "software";

  const query = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const status = STATUSES.find((s) => s === first(query.status)) ?? null;
  const search = (first(query.q) ?? "").trim().slice(0, 120);

  const supabase = await createSupabaseServerClient();
  const [{ data }, { data: links }, { data: locations }] = await Promise.all([
    supabase
      .from("surveys")
      .select("id, name, status, locales, default_locale, questions, has_unpublished_changes, updated_at")
      .eq("organization_id", organizationId)
      .neq("status", "archived")
      // A study's surveys live on the study's page.
      .is("study_id", null)
      .order("updated_at", { ascending: false }),
    supabase.from("survey_links").select("survey_id, location_id").eq("organization_id", organizationId).eq("is_active", true),
    supabase.from("locations").select("id").eq("organization_id", organizationId).is("archived_at", null),
  ]);
  const surveys = data ?? [];
  const openLocations = new Set((locations ?? []).map((l) => l.id));
  const workingLinks = (links ?? []).filter((l) => openLocations.has(l.location_id));

  // The last 30 days: everything together, then each survey customers can reach.
  const filters = parseDashboardFilters({});
  const range = rangeFor(filters);
  const collecting = surveys.filter((s) => s.status !== "draft");
  const [overall, ...perSurvey] = await Promise.all([
    getAnalytics(organizationId, filters, range),
    ...collecting.map((s) => getAnalytics(organizationId, { ...filters, survey: s.id }, range)),
  ]);
  const stats = new Map<string, Analytics>(collecting.map((s, i) => [s.id, perSurvey[i]!]));

  const count = (n: number) => formatCount(locale, n);
  const rating = (a: Analytics) => averageRating(a.totals.csatSum, a.totals.csatCount);
  const ratingLabel = (r: number | null) => (r === null ? "–" : formatNumber(locale, r, { minimumFractionDigits: 1, maximumFractionDigits: 1 }));

  // ───── Summary ─────
  const live = surveys.filter((s) => s.status === "published");
  const responsesChange = relativeChange(overall.totals.responses, overall.previous.responses);
  const missingLinks = Math.max(0, live.length * openLocations.size - workingLinks.filter((l) => live.some((s) => s.id === l.survey_id)).length);
  const summary = [
    { label: t("list.summary.live"), value: count(live.length), note: t("list.summary.liveNote", { count: count(surveys.length) }) },
    {
      label: t("list.summary.responses"),
      value: count(overall.totals.responses),
      note:
        responsesChange === null || Math.round(responsesChange * 100) === 0
          ? t("list.summary.allSurveys")
          : t("list.summary.vsPrevious", { change: `\u2066${responsesChange > 0 ? "+" : "−"}${formatPercent(locale, Math.abs(responsesChange), 0)}\u2069` }),
      good: responsesChange === null || Math.round(responsesChange * 100) === 0 ? null : responsesChange > 0,
    },
    { label: t("list.summary.rating"), value: ratingLabel(rating(overall)), note: t("list.summary.ratingNote") },
    {
      label: inApp ? t("list.summary.app") : t("list.summary.qr"),
      value: count(workingLinks.length),
      note: [
        inApp ? t("list.summary.appNote", { count: count(openLocations.size) }) : t("list.summary.qrNote", { count: count(openLocations.size) }),
        ...(missingLinks > 0 ? [inApp ? t("list.summary.appMissing", { count: count(missingLinks) }) : t("list.summary.qrMissing", { count: count(missingLinks) })] : []),
      ].join(" · "),
    },
  ];

  // ───── Cards ─────
  const languageLabel = { ar: "ع", en: "EN" } as const;
  const stepLabels = { questions: t("list.card.steps.questions"), text: t("list.card.steps.text"), options: t("list.card.steps.options") };
  const counts = { all: surveys.length, ...Object.fromEntries(STATUSES.map((s) => [s, surveys.filter((x) => x.status === s).length])) } as Record<
    "all" | (typeof STATUSES)[number],
    number
  >;
  const shown = surveys.filter((s) => (!status || s.status === status) && (!search || s.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())));

  const cards: SurveyCardData[] = shown.map((s) => {
    const questions = Array.isArray(s.questions) ? (s.questions as Question[]) : [];
    const a = stats.get(s.id);
    const linksHere = workingLinks.filter((l) => l.survey_id === s.id).length;
    const issues = s.status === "draft" ? publishIssues({ name: s.name, locales: s.locales, defaultLocale: s.default_locale, questions, thankYou: {}, theme: DEFAULT_THEME }) : [];
    const r = a ? rating(a) : null;
    return {
      id: s.id,
      name: s.name,
      status: s.status,
      meta: `${t("questionCount", { count: count(questions.length) })} · ${t("list.card.edited", { date: formatDate(locale, s.updated_at, { day: "numeric", month: "short" }) })}`,
      languages: s.locales.map((code) => ({ code, label: languageLabel[code] })),
      stats: a
        ? {
            responses: count(a.totals.responses),
            spark: a.daily.map((d) => d.responses),
            rating: r,
            ratingLabel: ratingLabel(r),
            qr: `${count(linksHere)}/${count(openLocations.size)}`,
          }
        : null,
      unpublished: s.status !== "draft" && s.has_unpublished_changes,
      steps:
        s.status === "draft"
          ? [
              { label: stepLabels.questions, done: !issues.some((i) => i.kind === "noQuestions") },
              { label: stepLabels.text, done: questions.length > 0 && !issues.some((i) => i.kind === "missingTitle") },
              { label: stepLabels.options, done: questions.length > 0 && !issues.some((i) => i.kind === "tooFewOptions" || i.kind === "missingOption") },
            ]
          : null,
      pausedSince: s.status === "paused" ? t("list.card.pausedSince", { date: formatDate(locale, s.updated_at, { day: "numeric", month: "long" }) }) : null,
      resultsLabel: t("list.card.resultsFor", { name: s.name }),
    };
  });

  const cardLabels = {
    languages: t("list.card.languages"),
    responses: t("list.card.responses"),
    rating: t("list.card.rating"),
    qr: inApp ? t("list.card.app") : t("list.card.qr"),
    branches: inApp ? t("list.card.touchpoints") : t("list.card.branches"),
    edit: t("list.card.edit"),
    share: inApp ? t("list.card.shareApp") : t("list.card.share"),
    results: t("list.card.results"),
    unpublished: t("list.card.unpublished"),
    reviewChanges: t("list.card.reviewChanges"),
    draftTitle: t("list.card.draftTitle"),
    ready: t("list.card.ready"),
    finish: t("list.card.finish"),
    pausedNote: inApp ? t("list.card.pausedNoteApp") : t("list.card.pausedNote"),
    resume: t("list.card.resume"),
  };

  // ───── Templates ─────
  const templates = canManage
    ? await Promise.all(
        templatesFor(membership.organization.product_line).map(async (template) => {
          const draft = await buildTemplateDraft(locale, template);
          const firstQuestion = draft.questions[0]!;
          return {
            template,
            name: t(`list.templates.names.${template}`),
            meta: t("list.templates.meta", { count: count(draft.questions.length) }),
            question: textIn(firstQuestion.title, locale, locale),
            kind: firstQuestion.type,
            choices: firstQuestion.type === "single_choice" || firstQuestion.type === "multiple_choice" ? firstQuestion.options.map((o) => textIn(o.label, locale, locale)) : [],
          };
        }),
      )
    : [];

  const filterHref = (s: (typeof STATUSES)[number] | null) => {
    const q = new URLSearchParams();
    if (s) q.set("status", s);
    if (search) q.set("q", search);
    const qs = q.toString();
    return `/surveys${qs ? `?${qs}` : ""}` as "/surveys";
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-2xl flex-col gap-1">
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="text-ink-600">{inApp ? t("subtitleApp") : t("subtitle")}</p>
        </div>
        {canManage && <CreateSurveyButton />}
      </div>
      {!canManage && <p className="text-sm text-ink-500">{t("readOnly")}</p>}

      {surveys.length > 0 && (
        <section aria-label={t("list.summary.label")} className="grid grid-cols-2 overflow-hidden rounded-card border border-ink-100 bg-white lg:grid-cols-4">
          {summary.map((s, i) => (
            <div
              key={s.label}
              className={cn("flex flex-col gap-1.5 border-ink-100 p-5 sm:px-6", i % 2 === 1 && "border-s", i >= 2 && "border-t lg:border-t-0", i === 2 && "lg:border-s")}
            >
              <span className="text-sm text-ink-500">{s.label}</span>
              <span className="font-display text-3xl leading-none font-extrabold tracking-tight tabular sm:text-4xl">{s.value}</span>
              <span className={cn("text-xs", s.good === true ? "font-semibold text-mint-700" : s.good === false ? "font-semibold text-ember-700" : "text-ink-500")}>{s.note}</span>
            </div>
          ))}
        </section>
      )}

      {surveys.length > 0 && (
        <div className="flex flex-wrap items-center gap-2.5">
          <nav aria-label={t("list.filters.label")} className="flex flex-wrap gap-0.5 rounded-control border border-ink-100 bg-white p-1">
            {([null, ...STATUSES] as const).map((s) => {
              const on = s === status;
              return (
                <Link
                  key={s ?? "all"}
                  href={filterHref(s)}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex h-9 items-center gap-2 rounded-[8px] px-3 text-sm outline-none transition-colors duration-[140ms] ease-[var(--ease-standard)] focus-visible:shadow-focus",
                    on ? "bg-ink font-semibold text-white" : "text-ink-700 hover:bg-ink-50",
                  )}
                >
                  {s ? t(`status.${s}`) : t("list.filters.all")}
                  <span className={cn("rounded-full px-1.5 text-xs tabular", on ? "bg-white/20" : "bg-ink-50")}>{count(counts[s ?? "all"])}</span>
                </Link>
              );
            })}
          </nav>
          <Form action="" replace scroll={false} role="search" className="relative ms-auto flex min-w-56 flex-1 items-center sm:max-w-72">
            {status && <input type="hidden" name="status" value={status} />}
            <Search aria-hidden strokeWidth={1.75} className="pointer-events-none absolute start-3 size-4 text-ink-500" />
            <label htmlFor="survey-search" className="sr-only">
              {t("list.filters.search")}
            </label>
            <input
              id="survey-search"
              type="search"
              name="q"
              defaultValue={search}
              placeholder={t("list.filters.search")}
              className="h-11 w-full rounded-control border border-ink-100 bg-white ps-9 pe-3 text-sm outline-none placeholder:text-ink-500 focus-visible:shadow-focus"
            />
          </Form>
        </div>
      )}

      {surveys.length === 0 ? (
        <p className="text-ink-600">{t("empty")}</p>
      ) : cards.length === 0 ? (
        <p className="rounded-card border border-ink-100 bg-white p-6 text-ink-600">{t("list.filters.noMatch")}</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {cards.map((c) => (
            <SurveyCard key={c.id} survey={c} labels={cardLabels} inApp={inApp} />
          ))}
        </div>
      )}

      {templates.length > 0 && (
        <section aria-labelledby="templates-title" className="flex flex-col gap-3.5 pt-2">
          <div className="flex flex-col gap-0.5">
            <h2 id="templates-title" className="font-sans text-xl font-bold">
              {t("list.templates.title")}
            </h2>
            <p className="text-sm text-ink-500">{t("list.templates.subtitle")}</p>
          </div>
          <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2", templates.length % 3 === 0 ? "xl:grid-cols-3" : "xl:grid-cols-4")}>
            {templates.map((tpl) => (
              <TemplateCard key={tpl.template} {...tpl} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
