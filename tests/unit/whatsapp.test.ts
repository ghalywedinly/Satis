import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { lastFour, normalizePhone } from "@/lib/whatsapp/phone";
import { readWebhook, validSignature } from "@/lib/whatsapp/webhook";
import { sendRequestSchema } from "@/modules/whatsapp/schemas";

describe("normalizePhone", () => {
  it("accepts Saudi mobiles however they're typed", () => {
    for (const typed of ["0501234567", "501234567", "966501234567", "+966 50 123 4567", "00966501234567", "050-123-4567", "٠٥٠١٢٣٤٥٦٧"]) {
      expect(normalizePhone(typed)).toBe("966501234567");
    }
  });

  it("accepts international numbers with + or 00", () => {
    expect(normalizePhone("+971 50 123 4567")).toBe("971501234567");
    expect(normalizePhone("0044 7700 900123")).toBe("447700900123");
  });

  it("rejects landlines, short numbers and text", () => {
    expect(normalizePhone("0112345678")).toBeNull();
    expect(normalizePhone("+966112345678")).toBeNull();
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("05012345678")).toBeNull();
    expect(normalizePhone("call me")).toBeNull();
    expect(normalizePhone("")).toBeNull();
  });

  it("keeps only the last 4 digits for the team", () => {
    expect(lastFour("966501234567")).toBe("4567");
  });
});

describe("sendRequestSchema", () => {
  const valid = { linkId: "11111111-1111-4111-8111-111111111111", phone: "0501234567", locale: "ar", orderRef: "", consent: "on" };

  it("normalizes the number", () => {
    expect(sendRequestSchema.parse(valid).phone).toBe("966501234567");
  });

  it("needs a valid number and the customer's consent", () => {
    const bad = sendRequestSchema.safeParse({ ...valid, phone: "123", consent: "" });
    expect(bad.success).toBe(false);
    const messages = bad.error?.issues.map((i) => `${String(i.path[0])}:${i.message}`);
    expect(messages).toContain("phone:phone");
    expect(messages).toContain("consent:consentRequired");
  });
});

describe("WhatsApp webhook", () => {
  const secret = "test-app-secret-0123456789";
  const body = JSON.stringify({ entry: [] });
  const sign = (b: string) => `sha256=${createHmac("sha256", secret).update(b).digest("hex")}`;

  it("accepts only calls signed with the app secret", () => {
    expect(validSignature(body, sign(body), secret)).toBe(true);
    expect(validSignature(body + " ", sign(body), secret)).toBe(false);
    expect(validSignature(body, sign(body), "another-secret-000000")).toBe(false);
    expect(validSignature(body, null, secret)).toBe(false);
    expect(validSignature(body, "sha256=abcd", secret)).toBe(false);
  });

  it("reads delivery updates and STOP replies, nothing else", () => {
    const payload = {
      entry: [
        {
          changes: [
            {
              value: {
                statuses: [
                  { id: "wamid.1", status: "delivered" },
                  { id: "wamid.2", status: "failed", errors: [{ code: 131026, title: "Message undeliverable" }] },
                  { id: "wamid.3", status: "sent" },
                ],
                messages: [
                  { from: "966501234567", type: "text", text: { body: " STOP " } },
                  { from: "966507654321", type: "text", text: { body: "إيقاف" } },
                  { from: "966500000000", type: "text", text: { body: "Thanks, great coffee" } },
                ],
              },
            },
          ],
        },
      ],
    };
    expect(readWebhook(payload)).toEqual({
      statuses: [
        { messageId: "wamid.1", status: "delivered", failure: null },
        { messageId: "wamid.2", status: "failed", failure: "131026 Message undeliverable" },
      ],
      optOuts: ["966501234567", "966507654321"],
    });
    expect(readWebhook(null)).toEqual({ statuses: [], optOuts: [] });
  });
});
