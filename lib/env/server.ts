import "server-only";
import { publicEnv } from "./public";
import { requiredInDeployedEnvs, serverEnvSchema } from "./schema";

export const serverEnv = serverEnvSchema.parse(process.env);

/**
 * Called once at server start (instrumentation.ts). Staging and production refuse to boot with
 * missing configuration instead of failing later on a customer's request.
 */
export function assertDeployedEnv() {
  if (serverEnv.APP_ENV === "development") return;
  if (serverEnv.RATE_LIMIT_DISABLED || serverEnv.EMAIL_OUTBOX_DIR) {
    throw new Error("RATE_LIMIT_DISABLED and EMAIL_OUTBOX_DIR are development-only settings.");
  }
  if (serverEnv.WHATSAPP_PROVIDER === "fake") throw new Error("WHATSAPP_PROVIDER=fake is a development-only setting.");
  if (serverEnv.SALLA_PROVIDER === "fake") throw new Error("SALLA_PROVIDER=fake is a development-only setting.");
  const values: Record<string, unknown> = { ...publicEnv, ...serverEnv };
  const whatsapp =
    serverEnv.WHATSAPP_PROVIDER === "meta"
      ? (["WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_ACCESS_TOKEN", "WHATSAPP_APP_SECRET", "WHATSAPP_VERIFY_TOKEN", "WHATSAPP_PHONE_SALT"] as const)
      : [];
  const salla =
    serverEnv.SALLA_PROVIDER === "salla" ? (["SALLA_CLIENT_ID", "SALLA_CLIENT_SECRET", "SALLA_WEBHOOK_SECRET", "SALLA_TOKEN_KEY"] as const) : [];
  const missing = [...requiredInDeployedEnvs, ...whatsapp, ...salla].filter((key) => !values[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables for ${serverEnv.APP_ENV}: ${missing.join(", ")}`);
  }
}
