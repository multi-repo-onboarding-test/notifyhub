import type { NotificationEvent } from "../types";
import { dispatchNotification } from "./dispatcher";

/**
 * Convenience wrapper for application code that sends notifications.
 * Normalizes the event payload and hands it to the dispatcher.
 */
export class NotificationClient {
  async send(event: NotificationEvent): Promise<void> {
    await dispatchNotification(this.normalize(event));
  }

  private normalize(event: NotificationEvent): NotificationEvent {
    const trimmedRecipient = event.recipient.trim();
    return {
      ...event,
      key: event.key.trim(),
      recipient:
        event.channel === "email" ? trimmedRecipient.toLowerCase() : trimmedRecipient,
      subject: event.subject?.trim(),
      body: event.body.trim(),
    };
  }
}
