import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { captureServerEvent } from "@/lib/observability/analytics";
import { reportError } from "@/lib/observability/errors";
import { getMemberships } from "@/lib/org/context";
import { hasFeature } from "@/lib/org/products";
import { can } from "@/lib/permissions";
import { signClaim } from "@/lib/salla/claim";
import { getSallaApi, saveSallaTokens, tokenKey } from "@/lib/salla/client";
import { siteOrigin, siteUrl } from "@/lib/seo";
import { linkStore } from "@/modules/salla/connections";
import { callbackUrl, takeConnection } from "@/modules/salla/oauth";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Salla sends the browser back here after the store approved Satis (from Satis's "Connect Salla"
 * button, or from installing Satis in the Salla App Store).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const started = await takeConnection();
  const locale = started?.locale ?? "ar";
  const page = (result: string) => NextResponse.redirect(`${siteUrl(locale, "/whatsapp")}?salla=${result}`);
  const code = params.get("code");
  const api = getSallaApi();
  const key = tokenKey();
  if (!api || !key) return page("error");
  if (!code) return page(params.get("error") === "access_denied" ? "cancelled" : "error");
  // Started in Satis: the state must match this browser's. From the App Store: there's none.
  const state = params.get("state");
  if (started && (!state || !same(state, started.state))) return page("error");

  try {
    const tokens = await api.exchangeCode(code, callbackUrl());
    const store = await api.store(tokens.accessToken);
    await saveSallaTokens(store.merchantId, tokens);

    const user = await getCurrentUser();
    const membership = started && user ? (await getMemberships()).find((m) => m.organization.id === started.organizationId) : undefined;
    if (!started || !membership) {
      // Installed from Salla: a manager links it to their business on the WhatsApp page.
      const claim = signClaim(store, key);
      const target = `${locale === "en" ? "/en" : ""}/whatsapp?claim=${encodeURIComponent(claim)}`;
      return NextResponse.redirect(user ? `${siteOrigin()}${target}` : `${siteUrl(locale, "/login")}?next=${encodeURIComponent(target)}`);
    }
    if (!can(membership.role, "surveys.manage") || !hasFeature(membership.organization.product_line, "salla")) return page("forbidden");
    const result = await linkStore(membership.organization.id, store, membership.organization.default_locale);
    if (result === "connected") captureServerEvent("salla_connected", user!.id, { organization_id: membership.organization.id });
    return page(result);
  } catch (error) {
    reportError(error, { area: "salla_connect" });
    return page("error");
  }
}
