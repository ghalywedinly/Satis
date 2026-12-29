import { z } from "zod";

/** Strips whitespace and wrapping quotes, which creep in when values are pasted into a dashboard. */
export const clean = (v: unknown) => (typeof v === "string" ? v.trim().replace(/^(["'])(.*)\1$/, "$2").trim() : v);

// Empty strings in .env files mean "not set".
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (clean(v) === "" ? undefined : clean(v)), schema.optional());

export const appEnvSchema = z.enum(["development", "staging", "production"]);

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.preprocess(clean, z.url()),
  NEXT_PUBLIC_SUPABASE_URL: optional(z.url()),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optional(z.string().min(1)),
  NEXT_PUBLIC_SENTRY_DSN: optional(z.url()),
  NEXT_PUBLIC_POSTHOG_KEY: optional(z.string().min(1)),
  /** Google Tag Manager container for the public marketing pages only. */
  NEXT_PUBLIC_GTM_ID: optional(z.string().regex(/^GTM-[A-Z0-9]+$/)),
});

export const serverEnvSchema = z.object({
  APP_ENV: appEnvSchema.default("development"),
  SUPABASE_SECRET_KEY: optional(z.string().min(1)),
  AUTH_EMAIL_HOOK_SECRET: optional(z.string().startsWith("v1,whsec_")),
  RESEND_API_KEY: optional(z.string().min(1)),
  EMAIL_FROM: optional(z.string().min(3)),
  POSTHOG_HOST: optional(z.url()),
  RATE_LIMIT_SALT: optional(z.string().min(16)),
  /** AI analysis (Phase 7). "fake" is a keyword-based stand-in for development and tests only. */
  AI_PROVIDER: optional(z.enum(["anthropic", "fake"])),
  AI_MODEL: optional(z.string().min(1)),
  ANTHROPIC_API_KEY: optional(z.string().min(1)),
  /** Shared secret Vercel Cron sends to /api/cron/* routes. */
  CRON_SECRET: optional(z.string().min(16)),
  /** Where "Book a meeting" requests are sent. Without it, bookings are only stored. */
  BOOKING_NOTIFY_EMAIL: optional(z.email()),
  EMAIL_OUTBOX_DIR: optional(z.string()),
  /**
   * WhatsApp feedback requests, sent from Satis's WhatsApp Business number through Meta's Cloud
   * API ("meta"). "fake" writes messages to EMAIL_OUTBOX_DIR/whatsapp instead: development only.
   * Leave empty to keep WhatsApp sending off. See docs/runbooks/whatsapp.md.
   */
  WHATSAPP_PROVIDER: optional(z.enum(["meta", "fake"])),
  WHATSAPP_PHONE_NUMBER_ID: optional(z.string().regex(/^\d{5,30}$/)),
  WHATSAPP_ACCESS_TOKEN: optional(z.string().min(20)),
  /** Meta app secret: checks that webhook calls really come from Meta. */
  WHATSAPP_APP_SECRET: optional(z.string().min(16)),
  /** Any long random string, also entered in Meta's webhook settings. */
  WHATSAPP_VERIFY_TOKEN: optional(z.string().min(16)),
  /** Name of the approved message template (default satis_feedback_request). */
  WHATSAPP_TEMPLATE: optional(z.string().regex(/^[a-z0-9_]{1,512}$/)),
  /** Salt for hashing customers' phone numbers. Never change it once set: opt-outs depend on it. */
  WHATSAPP_PHONE_SALT: optional(z.string().min(16)),
  /**
   * Salla app (Online businesses connect their store). "salla" uses the real Salla APIs; "fake" is a
   * pretend store for development and CI. Leave empty to hide the Salla connection.
   * See docs/runbooks/salla.md.
   */
  SALLA_PROVIDER: optional(z.enum(["salla", "fake"])),
  SALLA_CLIENT_ID: optional(z.string().min(8)),
  SALLA_CLIENT_SECRET: optional(z.string().min(8)),
  /** Webhook secret from the Salla Partners portal: checks X-Salla-Signature. */
  SALLA_WEBHOOK_SECRET: optional(z.string().min(8)),
  /** 32 random bytes, base64: encrypts the stores' Salla keys before they're stored. */
  SALLA_TOKEN_KEY: optional(z.string().min(40)),
  /** Development only: turns off rate limiting for automated tests. Rejected in staging/production. */
  RATE_LIMIT_DISABLED: z.preprocess((v) => v === "true", z.boolean()).default(false),
});

/** Variables that must be present outside local development. */
export const requiredInDeployedEnvs = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "AUTH_EMAIL_HOOK_SECRET",
  "RATE_LIMIT_SALT",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "NEXT_PUBLIC_SENTRY_DSN",
  "NEXT_PUBLIC_POSTHOG_KEY",
] as const;
