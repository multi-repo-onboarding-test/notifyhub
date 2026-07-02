import { deliverToProvider } from "../notify/sender";
import { eventsStore } from "../store/events-store";

/**
 * Immediate redelivery path for urgent notifications. Calls the provider
 * adapter directly so a failed urgent notification goes back out without
 * waiting on the scheduling layer.
 */
export async function handleUrgentRedelivery(eventKey: string): Promise<boolean> {
  const record = eventsStore.get(eventKey);
  if (!record) {
    return false;
  }

  const { event } = record;
  const result = await deliverToProvider({
    channel: event.channel,
    recipient: event.recipient,
    subject: event.subject,
    body: event.body,
  });

  eventsStore.setStatus(
    eventKey,
    result.ok ? "sent" : "failed",
    result.providerMessageId,
  );
  return result.ok;
}
