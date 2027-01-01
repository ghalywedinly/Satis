import "server-only";
import { serverEnv } from "@/lib/env/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { decryptSecret, encryptSecret, parseKey } from "./crypto";
import { type SallaProduct, sallaOrderProducts, sallaPhone } from "./webhook";

export type SallaTokens = { accessToken: string; refreshToken: string | null; expiresAt: Date | null };
export type SallaStore = { merchantId: number; name: string };
export type SallaOrder = { reference: string | null; status: string | null; phone: string | null; products: SallaProduct[] };

export interface SallaApi {
  /** Where to send the team to approve Satis on their Salla store. */
  authorizeUrl(state: string, redirectUri: string): string;
  exchangeCode(code: string, redirectUri: string): Promise<SallaTokens>;
  refresh(refreshToken: string): Promise<SallaTokens>;
  store(accessToken: string): Promise<SallaStore>;
  /** Null when the order doesn't exist (anymore). */
  order(accessToken: string, orderId: number): Promise<SallaOrder | null>;
}

const ACCOUNTS = "https://accounts.salla.sa/oauth2";
const API = "https://api.salla.dev/admin/v2";

class SallaError extends Error {}

const tokensFrom = (body: { access_token?: string; refresh_token?: string; expires_in?: number }): SallaTokens => {
  if (!body.access_token) throw new SallaError("Salla returned no access token");
  return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token ?? null,
    expiresAt: body.expires_in ? new Date(Date.now() + body.expires_in * 1000) : null,
  };
};

class RealSalla implements SallaApi {
  constructor(
    private readonly clientId: string,
    private readonly clientSecret: string,
  ) {}

  authorizeUrl(state: string, redirectUri: string) {
    const url = new URL(`${ACCOUNTS}/auth`);
    url.search = new URLSearchParams({ client_id: this.clientId, response_type: "code", redirect_uri: redirectUri, scope: "offline_access", state }).toString();
    return url.toString();
  }

  private async token(params: Record<string, string>) {
    const response = await fetch(`${ACCOUNTS}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({ client_id: this.clientId, client_secret: this.clientSecret, ...params }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new SallaError(`Salla token ${response.status}`);
    return tokensFrom(await response.json());
  }

  exchangeCode(code: string, redirectUri: string) {
    return this.token({ grant_type: "authorization_code", code, redirect_uri: redirectUri, scope: "offline_access" });
  }

  refresh(refreshToken: string) {
    return this.token({ grant_type: "refresh_token", refresh_token: refreshToken });
  }

  async store(accessToken: string) {
    const response = await fetch(`${ACCOUNTS}/user/info`, { headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new SallaError(`Salla user info ${response.status}`);
    const body = (await response.json()) as { data?: { merchant?: { id?: number | string; name?: string } } };
    const merchantId = Number(body.data?.merchant?.id);
    if (!Number.isSafeInteger(merchantId) || merchantId <= 0) throw new SallaError("Salla returned no store");
    return { merchantId, name: (body.data?.merchant?.name ?? "").trim().slice(0, 200) || String(merchantId) };
  }

  async order(accessToken: string, orderId: number) {
    const response = await fetch(`${API}/orders/${orderId}`, { headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
    if (response.status === 404) return null;
    if (!response.ok) throw new SallaError(`Salla order ${response.status}`);
    const body = (await response.json()) as {
      data?: { reference_id?: number | string; status?: { slug?: string }; customer?: { mobile?: string | number; mobile_code?: string }; items?: unknown };
    };
    if (!body.data) return null;
    return {
      reference: body.data.reference_id != null ? String(body.data.reference_id) : null,
      status: body.data.status?.slug ?? null,
      phone: sallaPhone(body.data.customer),
      products: sallaOrderProducts(body.data.items),
    };
  }
}

/**
 * DEVELOPMENT ONLY: a pretend Salla store, so the whole flow runs locally and in CI.
 * Signing in returns straight to Satis; order N belongs to a customer whose number ends in N.
 */
class FakeSalla implements SallaApi {
  authorizeUrl(state: string, redirectUri: string) {
    const url = new URL(redirectUri);
    url.search = new URLSearchParams({ code: "fake-code", state }).toString();
    return url.toString();
  }
  // Each sign-in is a different pretend store, so test runs never collide.
  async exchangeCode() {
    const merchantId = 1_000_000 + Math.floor(Math.random() * 1_000_000_000);
    return { accessToken: `fake-${merchantId}`, refreshToken: `fake-${merchantId}`, expiresAt: new Date(Date.now() + 14 * 86_400_000) };
  }
  async refresh(refreshToken: string) {
    return { accessToken: refreshToken, refreshToken, expiresAt: new Date(Date.now() + 14 * 86_400_000) };
  }
  async store(accessToken: string) {
    return { merchantId: Number(accessToken.slice(5)), name: "متجر تجريبي على سلة" };
  }
  async order(_token: string, orderId: number) {
    return {
      reference: String(100000 + (orderId % 100000)),
      status: "delivered",
      phone: `9665${String(orderId).padStart(8, "0").slice(-8)}`,
      products: [
        { product: "7001", name: "فستان سهرة كحلي", image: null },
        { product: "7002", name: "عطر ورد الطائف", image: null },
      ],
    };
  }
}

export function getSallaApi(): SallaApi | null {
  if (serverEnv.SALLA_PROVIDER === "fake") return serverEnv.APP_ENV === "development" ? new FakeSalla() : null;
  if (serverEnv.SALLA_PROVIDER === "salla" && serverEnv.SALLA_CLIENT_ID && serverEnv.SALLA_CLIENT_SECRET && serverEnv.SALLA_WEBHOOK_SECRET && tokenKey()) {
    return new RealSalla(serverEnv.SALLA_CLIENT_ID, serverEnv.SALLA_CLIENT_SECRET);
  }
  return null;
}

export const isSallaConfigured = () => getSallaApi() !== null;

/** The pretend store also ignores sending hours, so tests pass at any time of day. */
export const isFakeSalla = () => serverEnv.SALLA_PROVIDER === "fake" && serverEnv.APP_ENV === "development";

/** Webhook secret; development falls back to a fixed one so the fake flow can be signed. */
export function sallaWebhookSecret(): string | null {
  return serverEnv.SALLA_WEBHOOK_SECRET ?? (serverEnv.APP_ENV === "development" && serverEnv.SALLA_PROVIDER === "fake" ? "development-only-salla-secret" : null);
}

export function tokenKey(): Buffer | null {
  if (serverEnv.SALLA_TOKEN_KEY) return parseKey(serverEnv.SALLA_TOKEN_KEY);
  return serverEnv.APP_ENV === "development" ? Buffer.alloc(32, 7) : null;
}

function requireKey(): Buffer {
  const key = tokenKey();
  if (!key) throw new Error("SALLA_TOKEN_KEY is not set.");
  return key;
}

/** Saves a store's keys, encrypted. Server only. */
export async function saveSallaTokens(merchantId: number, tokens: SallaTokens) {
  const supabase = createSupabaseAdminClient();
  if (!supabase) throw new Error("Saving Salla keys needs SUPABASE_SECRET_KEY");
  const key = requireKey();
  const { error } = await supabase.rpc("salla_save_tokens", {
    p_merchant_id: merchantId,
    p_access_token: encryptSecret(tokens.accessToken, key),
    p_refresh_token: tokens.refreshToken ? encryptSecret(tokens.refreshToken, key) : null,
    p_expires_at: tokens.expiresAt?.toISOString() ?? null,
  });
  if (error) throw error;
}

export async function deleteSallaTokens(merchantId: number) {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return;
  const { error } = await supabase.rpc("salla_delete_tokens", { p_merchant_id: merchantId });
  if (error) throw error;
}

/** A working access key for the store, refreshed first when it's about to expire. */
export async function sallaAccessToken(api: SallaApi, merchantId: number): Promise<string | null> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return null;
  const { data: rows, error } = await supabase.rpc("salla_tokens_for", { p_merchant_id: merchantId });
  if (error) throw error;
  const data = rows?.[0];
  if (!data) return null;
  const key = requireKey();
  const expiresSoon = data.expires_at && new Date(data.expires_at).getTime() < Date.now() + 3600_000;
  if (!expiresSoon) return decryptSecret(data.access_token, key);
  if (!data.refresh_token) return null;
  const fresh = await api.refresh(decryptSecret(data.refresh_token, key));
  await saveSallaTokens(merchantId, fresh);
  return fresh.accessToken;
}
