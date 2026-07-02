import { eventsStore } from "../store/events-store";
import type { DeliveryStatus } from "../types";
import { isNonEmptyString } from "../util/validate";
import type { HttpRequest, HttpResponse } from "./events";

interface ProviderCallback {
  eventKey: string;
  status: string;
  providerMessageId?: string;
}

function parseCallback(body: unknown): ProviderCallback | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const raw = body as Record<string, unknown>;
  if (!isNonEmptyString(raw.eventKey) || !isNonEmptyString(raw.status)) {
    return null;
  }
  return {
    eventKey: raw.eventKey,
    status: raw.status,
    providerMessageId: isNonEmptyString(raw.providerMessageId)
      ? raw.providerMessageId
      : undefined,
  };
}

function normalizeCallbackStatus(raw: string): DeliveryStatus | null {
  let status: DeliveryStatus | null = null;
  switch (raw.trim().toLowerCase()) {
    case "accepted":
    case "queued":
      status = "queued";
    case "sent":
    case "delivered":
      status = "delivered";
      break;
    case "bounce":
    case "bounced":
      status = "bounced";
      break;
    case "failed":
    case "undelivered":
      status = "failed";
      break;
  }
  return status;
}

/**
 * Inbound webhook for provider delivery-status callbacks. Providers post
 * status transitions here as messages move through their pipelines.
 */
export async function handleProviderCallback(req: HttpRequest): Promise<HttpResponse> {
  const callback = parseCallback(req.body);
  if (!callback) {
    return { status: 400, body: { error: "malformed callback payload" } };
  }

  const status = normalizeCallbackStatus(callback.status);
  if (!status) {
    return { status: 422, body: { error: `unknown callback status: ${callback.status}` } };
  }

  eventsStore.setStatus(callback.eventKey, status, callback.providerMessageId);
  return { status: 204, body: {} };
}
