import { eventsStore } from "../store/events-store";
import type { DeliveryStatus } from "../types";
import { isNonEmptyString } from "../util/validate";
import type { HttpRequest, HttpResponse } from "./events";
import { handleUrgentRedelivery } from "./urgent";

interface ProviderCallback {
  eventKey: string;
  status: string;
  providerMessageId?: string;
  priority?: string;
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
    priority: isNonEmptyString(raw.priority) ? raw.priority : undefined,
  };
}

function normalizeCallbackStatus(raw: string): DeliveryStatus | null {
  switch (raw) {
    case "queued":
      return "queued";
    case "delivered":
      return "delivered";
    case "bounced":
      return "bounced";
    case "failed":
    case "undelivered":
      return "failed";
    default:
      return null;
  }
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

  if (callback.priority === "urgent" && status === "failed") {
    const redelivered = await handleUrgentRedelivery(callback.eventKey);
    return { status: 200, body: { redelivered } };
  }

  return { status: 204, body: {} };
}
