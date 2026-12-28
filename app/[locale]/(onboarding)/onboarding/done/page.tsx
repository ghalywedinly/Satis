import type { Metadata } from "next";
import { CreditCard, LogOut, PlugZap, UtensilsCrossed } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/i18n/format";
import { Link } from "@/lib/i18n/navigation";
import { resolveLocale } from "@/lib/i18n/server";
import { captureServerEvent } from "@/lib/observability/analytics";
import { requireMembership } from "@/lib/org/context";
import { OnboardingProgress, ONBOARDING_STEPS } from "@/modules/organizations/components/onboarding-progress";

export async function generateMetadata({ params }: PageProps<"/[locale]/onboarding/done">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "onboarding" });
  return { title: t("done.title") };
}

/** Onboarding step 8: where to put the QR code (software: add Satis to the app). */
export default async function OnboardingDonePage({ params }: PageProps<"/[locale]/onboarding/done">) {
  const locale = await resolveLocale(params);
  const { user, membership } = await requireMembership(locale);
  const t = await getTranslations({ locale, namespace: "onboarding" });
  captureServerEvent("onboarding_completed", user.id, { organization_id: membership.organization.id });
  const progress = <OnboardingProgress current={8} label={t("progress", { current: formatCount(locale, 8), total: formatCount(locale, ONBOARDING_STEPS) })} />;

  // Software: no QR code to place; the survey appears once Satis is added to the app.
  if (membership.organization.product_line === "software") {
    return (
      <div className="flex flex-col gap-8">
        {progress}
        <div className="flex flex-col gap-2">
          <h1 className="text-[32px] leading-tight font-extrabold sm:text-4xl">{t("doneApp.title")}</h1>
          <p className="text-lg text-muted-foreground">{t("doneApp.body")}</p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button asChild variant="ghost" size="lg">
            <Link href="/dashboard">{t("doneApp.later")}</Link>
          </Button>
          <Button asChild size="lg">
            <Link href="/install">
              <PlugZap aria-hidden strokeWidth={1.75} />
              {t("doneApp.install")}
            </Link>
          </Button>
        </div>
      </div>
    );
  }
  const tips = [
    { icon: CreditCard, text: t("done.tips.counter") },
    { icon: UtensilsCrossed, text: t("done.tips.tables") },
    { icon: LogOut, text: t("done.tips.exit") },
  ];

  return (
    <div className="flex flex-col gap-8">
      {progress}
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] leading-tight font-extrabold sm:text-4xl">{t("done.title")}</h1>
        <p className="text-lg text-muted-foreground">{t("done.body")}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {tips.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3 rounded-tile border border-border bg-white p-4">
            <Icon aria-hidden strokeWidth={1.75} className="size-5 shrink-0 text-ink rtl:-scale-x-100" />
            <span className="font-medium">{text}</span>
          </li>
        ))}
      </ul>
      <Button asChild size="lg" className="self-end">
        <Link href="/dashboard">{t("done.finish")}</Link>
      </Button>
    </div>
  );
}
