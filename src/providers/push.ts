import { config } from "../config";
import type { DeliveryPayload, ProviderResult } from "../types";

/** Client for the mobile push gateway. */
export async function sendPush(payload: DeliveryPayload): Promise<ProviderResult> {
  const response = await fetch(`${config.pushApiBaseUrl}/v1/send`, {
    method: "POST",
    headers: {
      Authorization: `key=${config.pushApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      to: payload.recipient,
      notification: {
        title: payload.subject ?? "NotifyHub",
        body: payload.body,
      },
    }),
  });

  if (response.ok) {
    const result = (await response.json()) as { message_id?: string };
    return { ok: true, providerMessageId: result.message_id };
  }
  if (response.status === 429 || response.status >= 500) {
    return { ok: false, retryable: true, detail: `push gateway returned ${response.status}` };
  }
  return { ok: false, retryable: false, detail: `push gateway returned ${response.status}` };
}
