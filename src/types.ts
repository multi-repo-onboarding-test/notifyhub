/** Delivery channels supported by the service. */
export type Channel = "email" | "sms" | "push";

/** A notification request as it flows through the service. */
export interface NotificationEvent {
  /** Idempotency key. Unique per logical event; duplicates are suppressed. */
  key: string;
  channel: Channel;
  /** Email address, E.164 phone number, or device token depending on channel. */
  recipient: string;
  subject?: string;
  body: string;
  metadata?: Record<string, string>;
}

/** The subset of an event that provider adapters need to send a message. */
export interface DeliveryPayload {
  channel: Channel;
  recipient: string;
  subject?: string;
  body: string;
}

/** Lifecycle states tracked for each notification event. */
export type DeliveryStatus =
  | "queued"
  | "sent"
  | "delivered"
  | "bounced"
  | "failed";

/** Outcome of a single provider send attempt. */
export interface ProviderResult {
  ok: boolean;
  providerMessageId?: string;
  /** Whether the failure is transient and worth retrying. */
  retryable?: boolean;
  detail?: string;
}
