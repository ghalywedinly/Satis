import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * A store installed from the Salla App Store (rather than from inside Satis) is linked to a
 * business afterwards: Satis signs "this browser just approved store X" for one hour, and a
 * manager of an Online business confirms it.
 */
export type StoreClaim = { merchantId: number; name: string };

const sign = (body: string, key: Buffer) => createHmac("sha256", key).update(`salla-claim:${body}`).digest("base64url");

export function signClaim(claim: StoreClaim, key: Buffer, now = Date.now()): string {
  const body = Buffer.from(JSON.stringify({ m: claim.merchantId, n: claim.name, e: now + 3600_000 })).toString("base64url");
  return `${body}.${sign(body, key)}`;
}

export function readClaim(value: string | undefined, key: Buffer, now = Date.now()): StoreClaim | null {
  if (!value) return null;
  const [body, mac] = value.split(".");
  if (!body || !mac) return null;
  const expected = Buffer.from(sign(body, key));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { m, n, e } = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { m: number; n: string; e: number };
    if (typeof e !== "number" || e < now || !Number.isSafeInteger(m) || typeof n !== "string") return null;
    return { merchantId: m, name: n };
  } catch {
    return null;
  }
}
