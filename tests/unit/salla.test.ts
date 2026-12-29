import { createHmac, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { readClaim, signClaim } from "@/lib/salla/claim";
import { decryptSecret, encryptSecret } from "@/lib/salla/crypto";
import { sendTimeFor, withinSendingHours } from "@/lib/salla/schedule";
import { readSallaEvent, sallaPhone, validSallaSignature } from "@/lib/salla/webhook";

describe("Salla webhook", () => {
  const secret = "salla-webhook-secret";
  const body = JSON.stringify({ event: "order.status.updated", merchant: 1234 });
  const sign = (b: string) => createHmac("sha256", secret).update(b).digest("hex");

  it("accepts only calls signed with the webhook secret", () => {
    expect(validSallaSignature(body, sign(body), secret)).toBe(true);
    expect(validSallaSignature(`${body} `, sign(body), secret)).toBe(false);
    expect(validSallaSignature(body, sign(body), "another-secret")).toBe(false);
    expect(validSallaSignature(body, null, secret)).toBe(false);
    expect(validSallaSignature(body, "not-hex", secret)).toBe(false);
  });

  it("picks up delivered and completed orders, with the customer's number", () => {
    expect(
      readSallaEvent({
        event: "order.status.updated",
        merchant: 1234,
        data: { order: { id: 98765, reference_id: 10234, status: { slug: "delivered" }, customer: { mobile: 501234567, mobile_code: "+966" } } },
      }),
    ).toEqual({ kind: "order_done", merchantId: 1234, orderId: 98765, reference: "10234", phone: "966501234567" });
    expect(readSallaEvent({ event: "order.updated", merchant: "1234", data: { id: 5, status: { slug: "completed" } } })).toEqual({
      kind: "order_done",
      merchantId: 1234,
      orderId: 5,
      reference: null,
      phone: null,
    });
    // The status can also sit on the event itself.
    expect(readSallaEvent({ event: "order.status.updated", merchant: 1, data: { status: "delivered", order: { id: 7 } } })?.kind).toBe("order_done");
  });

  it("ignores other statuses and events, and notices uninstalls", () => {
    expect(readSallaEvent({ event: "order.status.updated", merchant: 1, data: { order: { id: 7, status: { slug: "in_progress" } } } })?.kind).toBe("other");
    expect(readSallaEvent({ event: "order.created", merchant: 1, data: { id: 7, status: { slug: "delivered" } } })?.kind).toBe("other");
    expect(readSallaEvent({ event: "app.uninstalled", merchant: 1 })).toEqual({ kind: "uninstalled", merchantId: 1 });
    expect(readSallaEvent({ event: "order.updated" })).toBeNull();
    expect(readSallaEvent(null)).toBeNull();
  });

  it("reads Salla's mobile numbers in their different forms", () => {
    expect(sallaPhone({ mobile: "0501234567", mobile_code: "966" })).toBe("966501234567");
    expect(sallaPhone({ mobile: 501234567, mobile_code: "+966" })).toBe("966501234567");
    expect(sallaPhone({ mobile: "0501234567" })).toBe("966501234567");
    expect(sallaPhone({ mobile: "501234567", mobile_code: "+971" })).toBe("971501234567");
    expect(sallaPhone({ mobile: "" })).toBeNull();
    expect(sallaPhone(null)).toBeNull();
  });
});

describe("Salla keys at rest", () => {
  const key = randomBytes(32);

  it("encrypts and decrypts, and rejects tampering or the wrong key", () => {
    const sealed = encryptSecret("access-token-value", key);
    expect(sealed).toMatch(/^v1\./);
    expect(sealed).not.toContain("access-token-value");
    expect(decryptSecret(sealed, key)).toBe("access-token-value");
    expect(() => decryptSecret(sealed, randomBytes(32))).toThrow();
    const parts = sealed.split(".");
    parts[3] = Buffer.from("tampered").toString("base64url");
    expect(() => decryptSecret(parts.join("."), key)).toThrow();
  });

  it("signs store links for an hour", () => {
    const now = Date.UTC(2026, 11, 29, 12);
    const claim = signClaim({ merchantId: 42, name: "متجر" }, key, now);
    expect(readClaim(claim, key, now + 1000)).toEqual({ merchantId: 42, name: "متجر" });
    expect(readClaim(claim, key, now + 2 * 3600_000)).toBeNull();
    expect(readClaim(claim, randomBytes(32), now)).toBeNull();
    expect(readClaim(`${claim}x`, key, now)).toBeNull();
    expect(readClaim(undefined, key, now)).toBeNull();
  });
});

describe("when Salla messages go out", () => {
  // Riyadh is UTC+3.
  const riyadh = (day: number, hour: number, minute = 0) => new Date(Date.UTC(2026, 11, day, hour - 3, minute));

  it("only during the day in Riyadh", () => {
    expect(withinSendingHours(riyadh(29, 10))).toBe(true);
    expect(withinSendingHours(riyadh(29, 20, 59))).toBe(true);
    expect(withinSendingHours(riyadh(29, 21))).toBe(false);
    expect(withinSendingHours(riyadh(29, 3))).toBe(false);
  });

  it("the chosen number of days after delivery, moved out of the night", () => {
    expect(sendTimeFor(riyadh(29, 15), 1)).toEqual(riyadh(30, 15));
    expect(sendTimeFor(riyadh(29, 15), 0)).toEqual(riyadh(29, 15));
    // Delivered late in the evening: next morning at 10.
    expect(sendTimeFor(riyadh(29, 22), 0)).toEqual(riyadh(30, 10));
    // Delivered after midnight: that morning at 10.
    expect(sendTimeFor(riyadh(29, 2), 2)).toEqual(riyadh(31, 10));
  });
});
