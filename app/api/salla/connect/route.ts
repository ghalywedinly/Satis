import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getActiveMembership } from "@/lib/org/context";
import { hasFeature } from "@/lib/org/products";
import { can } from "@/lib/permissions";
import { getSallaApi } from "@/lib/salla/client";
import { siteUrl } from "@/lib/seo";
import { callbackUrl, rememberConnection } from "@/modules/salla/oauth";

/** "Connect Salla" on the WhatsApp page: sends a manager of an Online business to approve Satis on Salla. */
export async function GET(request: NextRequest) {
  const locale = request.nextUrl.searchParams.get("locale") === "en" ? "en" : "ar";
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(`${siteUrl(locale, "/login")}?next=${encodeURIComponent(locale === "en" ? "/en/whatsapp" : "/whatsapp")}`);
  const membership = await getActiveMembership();
  const api = getSallaApi();
  if (!api || !membership || !can(membership.role, "surveys.manage") || !hasFeature(membership.organization.product_line, "salla")) {
    return NextResponse.redirect(`${siteUrl(locale, "/whatsapp")}?salla=forbidden`);
  }
  const state = randomBytes(24).toString("base64url");
  await rememberConnection({ state, organizationId: membership.organization.id, locale });
  return NextResponse.redirect(api.authorizeUrl(state, callbackUrl()));
}
