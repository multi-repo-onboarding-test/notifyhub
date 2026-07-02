import type { Channel, NotificationEvent } from "../types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const E164_PATTERN = /^\+[1-9]\d{6,14}$/;

const CHANNELS: readonly Channel[] = ["email", "sms", "push"];

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isEmailAddress(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}

export function isPhoneNumber(value: string): boolean {
  return E164_PATTERN.test(value);
}

export function isChannel(value: unknown): value is Channel {
  return typeof value === "string" && (CHANNELS as readonly string[]).includes(value);
}

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface IngestValidationResult {
  event: NotificationEvent | null;
  issues: ValidationIssue[];
}

/** Validate an inbound ingestion payload and shape it into an event. */
export function validateIngestPayload(body: unknown): IngestValidationResult {
  if (typeof body !== "object" || body === null) {
    return { event: null, issues: [{ field: "body", message: "payload must be a JSON object" }] };
  }

  const raw = body as Record<string, unknown>;
  const issues: ValidationIssue[] = [];

  if (!isNonEmptyString(raw.key)) {
    issues.push({ field: "key", message: "key is required" });
  }
  if (!isChannel(raw.channel)) {
    issues.push({ field: "channel", message: "channel must be one of email, sms, push" });
  }
  if (!isNonEmptyString(raw.recipient)) {
    issues.push({ field: "recipient", message: "recipient is required" });
  }
  if (!isNonEmptyString(raw.body)) {
    issues.push({ field: "body", message: "body is required" });
  }

  if (isChannel(raw.channel) && isNonEmptyString(raw.recipient)) {
    if (raw.channel === "email" && !isEmailAddress(raw.recipient)) {
      issues.push({ field: "recipient", message: "recipient must be a valid email address" });
    }
    if (raw.channel === "sms" && !isPhoneNumber(raw.recipient)) {
      issues.push({ field: "recipient", message: "recipient must be an E.164 phone number" });
    }
  }

  if (issues.length > 0) {
    return { event: null, issues };
  }

  return {
    event: {
      key: (raw.key as string).trim(),
      channel: raw.channel as Channel,
      recipient: (raw.recipient as string).trim(),
      subject: isNonEmptyString(raw.subject) ? raw.subject.trim() : undefined,
      body: raw.body as string,
    },
    issues: [],
  };
}
