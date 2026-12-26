import { ChevronLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/lib/i18n/navigation";
import type { Locale } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";
import type { SurveyRow } from "../queries";
import { SurveyStatusBadge } from "./survey-status-badge";
import { SurveyStatusControl } from "./survey-status-control";

export async function SurveyHeader({
  locale,
  survey,
  active,
  canManage,
  inApp = false,
}: {
  locale: Locale;
  survey: SurveyRow;
  active: "edit" | "share";
  canManage: boolean;
  /** Software businesses share surveys as an in-app widget, not QR codes. */
  inApp?: boolean;
}) {
  const [t, ts] = await Promise.all([getTranslations({ locale, namespace: "surveys" }), getTranslations({ locale, namespace: "studies" })]);
  const tabs = [
    { key: "edit", href: `/surveys/${survey.id}`, label: t("tabs.edit") },
    { key: "share", href: `/surveys/${survey.id}/share`, label: inApp ? t("tabs.shareApp") : t("tabs.share") },
  ] as const;

  return (
    <div className="flex flex-col gap-4 print:hidden">
      <Link
        href={survey.study_id ? `/studies/${survey.study_id}` : "/surveys"}
        className="flex items-center gap-1 self-start rounded-control text-sm font-semibold text-muted-foreground outline-none hover:text-ink focus-visible:shadow-focus"
      >
        <ChevronLeft aria-hidden strokeWidth={1.75} className="size-4 rtl:-scale-x-100" />
        {survey.study ? survey.study.name : t("builder.backToSurveys")}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="me-auto text-3xl font-extrabold">{survey.name}</h1>
        {survey.study_phase && (
          <span className={cn("slice-sm px-2.5 py-1 text-xs font-bold", survey.study_phase === "pre" ? "bg-ink text-sand" : "bg-ultramarine text-white")}>
            {ts(`phaseLong.${survey.study_phase}`)}
          </span>
        )}
        <SurveyStatusBadge status={survey.status} />
        {survey.has_unpublished_changes && <span className="text-xs font-medium text-muted-foreground">{t("unpublishedChanges")}</span>}
        {canManage && (survey.status === "published" || survey.status === "paused") && (
          <SurveyStatusControl surveyId={survey.id} status={survey.status} />
        )}
      </div>
      <nav className="flex gap-1 border-b border-border">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={active === tab.key ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2.5 text-sm font-semibold outline-none focus-visible:shadow-focus",
              active === tab.key ? "border-ultramarine text-ink" : "border-transparent text-muted-foreground hover:text-ink",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
