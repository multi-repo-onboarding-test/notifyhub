import { config } from "../config";
import type { DeliveryPayload, ProviderResult } from "../types";

/** Thin client for the transactional email provider's HTTP API. */
export async function sendEmail(payload: DeliveryPayload): Promise<ProviderResult> {
  const response = await fetch(`${config.emailApiBaseUrl}/v3/mail/send`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.emailApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: payload.recipient }] }],
      from: { email: config.emailFromAddress },
      subject: payload.subject ?? "(no subject)",
      content: [{ type: "text/plain", value: payload.body }],
    }),
  });

  if (response.status === 202) {
    return {
      ok: true,
      providerMessageId: response.headers.get("x-message-id") ?? undefined,
    };
  }
  if (response.status === 429 || response.status >= 500) {
    return { ok: false, retryable: true, detail: `email provider returned ${response.status}` };
  }
  return { ok: false, retryable: false, detail: `email provider returned ${response.status}` };
}
