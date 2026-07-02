import { dispatchNotification } from "../notify/dispatcher";
import { validateIngestPayload } from "../util/validate";

export interface HttpRequest {
  body: unknown;
}

export interface HttpResponse {
  status: number;
  body: Record<string, unknown>;
}

/**
 * Ingestion endpoint for user events. Validates the payload and routes the
 * resulting notification through the dispatcher.
 */
export async function handleEventIngest(req: HttpRequest): Promise<HttpResponse> {
  const { event, issues } = validateIngestPayload(req.body);
  if (!event) {
    return { status: 400, body: { errors: issues } };
  }

  const dispatched = await dispatchNotification(event);
  return {
    status: 202,
    body: { accepted: true, key: event.key, duplicate: !dispatched },
  };
}
