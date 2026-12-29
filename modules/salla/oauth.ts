import "server-only";
import { cookies } from "next/headers";
import { siteOrigin } from "@/lib/seo";

export const STATE_COOKIE = "satis_salla_state";
export const callbackUrl = () => `${siteOrigin()}/api/salla/callback`;

/** The sign-in started from Satis: which business it's for, the page language, and a random check. */
export type StartedConnection = { state: string; organizationId: string; locale: "ar" | "en" };

export async function rememberConnection(started: StartedConnection) {
  (await cookies()).set(STATE_COOKIE, JSON.stringify(started), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Salla sends the browser back with a top-level GET, which lax cookies survive.
    sameSite: "lax",
    maxAge: 15 * 60,
    path: "/api/salla",
  });
}

export async function takeConnection(): Promise<StartedConnection | null> {
  const jar = await cookies();
  const raw = jar.get(STATE_COOKIE)?.value;
  jar.delete({ name: STATE_COOKIE, path: "/api/salla" });
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as StartedConnection;
    return typeof value.state === "string" && typeof value.organizationId === "string" && (value.locale === "ar" || value.locale === "en") ? value : null;
  } catch {
    return null;
  }
}
