import { config } from "../config";
import type { DeliveryPayload, ProviderResult } from "../types";

// SMS delivery goes through Twilio's Programmable Messaging API.
const TWILIO_API_BASE = "https://api.twilio.com/2010-04-01";

function authHeader(): string {
  const credentials = Buffer.from(
    `${config.twilioAccountSid}:${config.twilioAuthToken}`,
  ).toString("base64");
  return `Basic ${credentials}`;
}

export async function sendSms(payload: DeliveryPayload): Promise<ProviderResult> {
  const url = `${TWILIO_API_BASE}/Accounts/${config.twilioAccountSid}/Messages.json`;
  const form = new URLSearchParams({
    To: payload.recipient,
    From: config.twilioFromNumber,
    Body: payload.body,
  });

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  if (response.status === 201) {
    const created = (await response.json()) as { sid?: string };
    return { ok: true, providerMessageId: created.sid };
  }

  if (response.status === 429) {
    // Twilio throttles per account; back off and try again later.
    const retryAfterSeconds = Number(response.headers.get("Retry-After") ?? "1");
    return {
      ok: false,
      retryable: true,
      detail: `Twilio rate limit, retry after ${retryAfterSeconds}s`,
    };
  }

  if (response.status >= 500) {
    return { ok: false, retryable: true, detail: `Twilio returned ${response.status}` };
  }

  return { ok: false, retryable: false, detail: `Twilio returned ${response.status}` };
}
