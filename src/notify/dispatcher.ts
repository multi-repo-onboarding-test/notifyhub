import { defaultDispatchQueue } from "../queue/dispatch-queue";
import { eventsStore } from "../store/events-store";
import type { DeliveryPayload, NotificationEvent } from "../types";
import { deliverToProvider } from "./sender";

function toPayload(event: NotificationEvent): DeliveryPayload {
  return {
    channel: event.channel,
    recipient: event.recipient,
    subject: event.subject,
    body: event.body,
  };
}

/**
 * Deliver a notification event through the dispatch queue.
 *
 * This is the single entry point for outbound deliveries: the queue
 * suppresses duplicate event keys, and delivery state is recorded in the
 * events store. Returns true when the event was dispatched, false when it
 * was suppressed as a duplicate.
 */
export async function dispatchNotification(event: NotificationEvent): Promise<boolean> {
  return defaultDispatchQueue.enqueueOnce(event.key, async () => {
    eventsStore.put(event);
    const result = await deliverToProvider(toPayload(event));
    eventsStore.setStatus(
      event.key,
      result.ok ? "sent" : "failed",
      result.providerMessageId,
    );
  });
}
