/**
 * Typed application configuration.
 *
 * All environment access goes through this module so the rest of the service
 * never touches process.env directly.
 */
export interface AppConfig {
  port: number;
  maxDeliveryAttempts: number;
  emailApiBaseUrl: string;
  emailApiKey: string;
  emailFromAddress: string;
  twilioAccountSid: string;
  twilioAuthToken: string;
  twilioFromNumber: string;
  pushApiBaseUrl: string;
  pushApiKey: string;
  digestIntervalMinutes: number;
}

function stringVar(env: NodeJS.ProcessEnv, name: string, fallback: string): string {
  const value = env[name];
  return value !== undefined && value.length > 0 ? value : fallback;
}

function numberVar(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const raw = env[name];
  if (raw === undefined || raw.length === 0) {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Environment variable ${name} must be a positive number, got "${raw}"`);
  }
  return parsed;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    port: numberVar(env, "NOTIFYHUB_PORT", 8080),
    maxDeliveryAttempts: numberVar(env, "NOTIFYHUB_MAX_DELIVERY_ATTEMPTS", 4),
    emailApiBaseUrl: stringVar(env, "NOTIFYHUB_EMAIL_API_BASE_URL", "https://api.sendgrid.com"),
    emailApiKey: stringVar(env, "NOTIFYHUB_EMAIL_API_KEY", ""),
    emailFromAddress: stringVar(env, "NOTIFYHUB_EMAIL_FROM", "no-reply@notifyhub.internal"),
    twilioAccountSid: stringVar(env, "NOTIFYHUB_TWILIO_ACCOUNT_SID", ""),
    twilioAuthToken: stringVar(env, "NOTIFYHUB_TWILIO_AUTH_TOKEN", ""),
    twilioFromNumber: stringVar(env, "NOTIFYHUB_TWILIO_FROM_NUMBER", ""),
    pushApiBaseUrl: stringVar(env, "NOTIFYHUB_PUSH_API_BASE_URL", "https://fcm.googleapis.com"),
    pushApiKey: stringVar(env, "NOTIFYHUB_PUSH_API_KEY", ""),
    digestIntervalMinutes: numberVar(env, "NOTIFYHUB_DIGEST_INTERVAL_MINUTES", 60),
  };
}

export const config = loadConfig();
