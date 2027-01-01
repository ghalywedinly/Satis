import { cookies } from "next/headers";
import { isPlatformAdmin } from "@/modules/bookings/queries";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { AnalyticsIdentity } from "@/components/app-shell/analytics-identity";
import { AppFrame } from "@/components/app-shell/app-frame";
import { SIDEBAR_COOKIE } from "@/components/app-shell/sidebar-cookie";
import { type NavItem } from "@/components/app-shell/main-nav";
import { getProfile } from "@/lib/auth/session";
import { formatCount } from "@/lib/i18n/format";
import { resolveLocale } from "@/lib/i18n/server";
import { getMemberships, requireMembership } from "@/lib/org/context";
import { hasFeature } from "@/lib/org/products";
import { can } from "@/lib/permissions";
import { countUnread } from "@/modules/feedback/queries";

/**
 * Shell for every page inside a business. The proxy already redirects signed-out visitors;
 * this re-checks on the server and sends people without a business to onboarding.
 */
export default async function AppLayout({ children, params }: LayoutProps<"/[locale]">) {
  const locale = await resolveLocale(params);
  const { user, membership } = await requireMembership(locale);
  const [profile, memberships, t, unread, cookieStore] = await Promise.all([
    getProfile(user.id),
    getMemberships(),
    getTranslations({ locale, namespace: "common" }),
    countUnread(membership.organization.id),
    cookies(),
  ]);
  const admin = await isPlatformAdmin();
  const product = membership.organization.product_line;

  const nav: NavItem[] = [
    { href: "/dashboard", label: "dashboard" },
    { href: "/inbox", label: "inbox", group: "feedback", badge: unread > 0 ? formatCount(locale, Math.min(unread, 99)) + (unread > 99 ? "+" : "") : undefined },
    // Each product shows only its own features (lib/org/products.ts).
    ...(hasFeature(product, "coupons") ? [{ href: "/coupons", label: "coupons", group: "feedback" } as const] : []),
    ...(hasFeature(product, "publicPage") && can(membership.role, "organization.edit") ? [{ href: "/public-page", label: "score", group: "feedback" } as const] : []),
    { href: "/surveys", label: "surveys", group: "collect" },
    { href: "/studies", label: "studies", group: "collect" },
    { href: "/locations", label: product === "software" ? "touchpoints" : "locations", group: "collect" },
    ...(hasFeature(product, "inAppWidget") ? [{ href: "/install", label: "install", group: "collect" } as const] : []),
    ...(hasFeature(product, "productReviews") ? [{ href: "/product-reviews", label: "productReviews", group: "feedback" } as const] : []),
    ...(hasFeature(product, "whatsapp") ? [{ href: "/whatsapp", label: "whatsapp", group: "collect" } as const] : []),
    { href: "/team", label: "team", group: "setup" },
    ...(can(membership.role, "organization.edit") ? [{ href: "/settings", label: "settings", group: "setup" } as const] : []),
    // The Satis team's own area (demo bookings); hidden for everyone else.
    ...(admin ? [{ href: "/admin/bookings", label: "bookings", group: "setup" } as const] : []),
  ];

  return (
    <div className="app-glass app-backdrop relative isolate flex min-h-dvh flex-col">
      <div aria-hidden className="app-backdrop fixed inset-0 -z-10 print:hidden" />
      <AnalyticsIdentity userId={user.id} />
      <a
        href="#content"
        className="sr-only z-50 rounded-control print:hidden bg-white px-3 py-2 focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:shadow-focus"
      >
        {t("skipToContent")}
      </a>
      <AppFrame
        items={nav}
        current={{ id: membership.organization.id, name: membership.organization.name }}
        organizations={memberships.map((m) => ({ id: m.organization.id, name: m.organization.name }))}
        name={profile?.full_name ?? null}
        email={user.email ?? null}
        initialCollapsed={cookieStore.get(SIDEBAR_COOKIE)?.value === "collapsed"}
      >
        {product === "software" ? <SoftwareWording>{children}</SoftwareWording> : children}
      </AppFrame>
    </div>
  );
}

/**
 * Software businesses collect feedback at touchpoints, not branches: the same screens, with the
 * "locations" wording swapped for "touchpoints" in client components below this point.
 */
async function SoftwareWording({ children }: { children: React.ReactNode }) {
  const messages = await getMessages();
  return <NextIntlClientProvider messages={{ ...messages, locations: messages.touchpoints }}>{children}</NextIntlClientProvider>;
}
