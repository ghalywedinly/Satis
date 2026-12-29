import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { serverEnv } from "@/lib/env/server";

export type WhatsAppMessage = {
  /** Digits in international form, from normalizePhone. */
  to: string;
  locale: "ar" | "en";
  /** Shown in the message: "{business} would like to hear about your visit". */
  business: string;
  /** The part of the survey address after /s/, for the template's button (code, language, token). */
  surveyPath: string;
};

/** WhatsApp refused or failed to send. `reason` is safe to store: it never holds the number. */
export class WhatsAppSendError extends Error {
  constructor(readonly reason: string) {
    super(reason);
  }
}

export interface WhatsAppProvider {
  send(message: WhatsAppMessage): Promise<{ messageId: string }>;
}

const GRAPH = "https://graph.facebook.com/v21.0";

/**
 * Meta's WhatsApp Cloud API, sending an approved template from Satis's number. The template has
 * the business name as its only body variable and a "Rate your visit" URL button whose address
 * ends in a variable: https://<site>/s/{{1}} (see docs/runbooks/whatsapp.md).
 */
class MetaProvider implements WhatsAppProvider {
  constructor(
    private readonly phoneNumberId: string,
    private readonly token: string,
    private readonly template: string,
  ) {}

  async send({ to, locale, business, surveyPath }: WhatsAppMessage) {
    const response = await fetch(`${GRAPH}/${this.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: this.template,
          language: { code: locale },
          components: [
            { type: "body", parameters: [{ type: "text", text: business.slice(0, 60) }] },
            { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: surveyPath }] },
          ],
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const body = (await response.json().catch(() => null)) as { messages?: { id: string }[]; error?: { code?: number; message?: string } } | null;
    const messageId = body?.messages?.[0]?.id;
    if (!response.ok || !messageId) {
      // Meta's error messages describe the request, not the recipient.
      throw new WhatsAppSendError(`meta ${response.status} ${body?.error?.code ?? ""} ${body?.error?.message ?? ""}`.trim().slice(0, 200));
    }
    return { messageId };
  }
}

/**
 * DEVELOPMENT ONLY: writes the message to EMAIL_OUTBOX_DIR/whatsapp (end-to-end tests open the
 * link from there) and prints it without the number.
 */
class DevOutboxProvider implements WhatsAppProvider {
  async send(message: WhatsAppMessage) {
    const messageId = `wamid.dev.${randomBytes(9).toString("hex")}`;
    console.info(`[whatsapp:dev] ${message.locale} "${message.business}" /s/${message.surveyPath}`);
    const dir = serverEnv.EMAIL_OUTBOX_DIR;
    if (dir) {
      await mkdir(path.join(dir, "whatsapp"), { recursive: true });
      await writeFile(path.join(dir, "whatsapp", `${Date.now()}-${message.to}.json`), JSON.stringify({ ...message, messageId }, null, 2));
    }
    return { messageId };
  }
}

export function getWhatsAppProvider(): WhatsAppProvider | null {
  if (serverEnv.WHATSAPP_PROVIDER === "fake") return serverEnv.APP_ENV === "development" ? new DevOutboxProvider() : null;
  if (serverEnv.WHATSAPP_PROVIDER === "meta" && serverEnv.WHATSAPP_PHONE_NUMBER_ID && serverEnv.WHATSAPP_ACCESS_TOKEN && phoneSalt()) {
    return new MetaProvider(serverEnv.WHATSAPP_PHONE_NUMBER_ID, serverEnv.WHATSAPP_ACCESS_TOKEN, serverEnv.WHATSAPP_TEMPLATE ?? "satis_feedback_request");
  }
  return null;
}

export const isWhatsAppConfigured = () => getWhatsAppProvider() !== null;

function phoneSalt(): string | null {
  if (serverEnv.WHATSAPP_PHONE_SALT) return serverEnv.WHATSAPP_PHONE_SALT;
  return serverEnv.APP_ENV === "development" ? "development-only-phone-salt" : null;
}

/** Salted hash of a normalized number: lets us spot repeats and opt-outs without storing it. */
export function hashPhone(phone: string): string {
  const salt = phoneSalt();
  if (!salt) throw new Error("WHATSAPP_PHONE_SALT is not set.");
  return createHash("sha256").update(`${salt}:${phone}`).digest("hex");
}

/** 22 random letters and digits (about 130 bits), for the survey link. */
export function newRequestToken(): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = randomBytes(22);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
