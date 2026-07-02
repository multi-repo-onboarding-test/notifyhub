import { NotificationClient } from "../notify/notification-client";
import type { Channel } from "../types";
import { isChannel, isNonEmptyString } from "../util/validate";
import type { HttpRequest, HttpResponse } from "./events";

interface AnnouncementRequest {
  announcementId: string;
  channel: Channel;
  subject?: string;
  body: string;
  recipients: string[];
}

function parseAnnouncement(body: unknown): AnnouncementRequest | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const raw = body as Record<string, unknown>;
  if (
    !isNonEmptyString(raw.announcementId) ||
    !isChannel(raw.channel) ||
    !isNonEmptyString(raw.body) ||
    !Array.isArray(raw.recipients) ||
    raw.recipients.length === 0 ||
    !raw.recipients.every(isNonEmptyString)
  ) {
    return null;
  }
  return {
    announcementId: raw.announcementId,
    channel: raw.channel,
    subject: isNonEmptyString(raw.subject) ? raw.subject : undefined,
    body: raw.body,
    recipients: raw.recipients,
  };
}

/**
 * Bulk announcement endpoint. Fans a single message out to every recipient
 * on the list, one notification event per recipient.
 */
export async function handleBulkAnnouncement(
  req: HttpRequest,
  client: NotificationClient = new NotificationClient(),
): Promise<HttpResponse> {
  const announcement = parseAnnouncement(req.body);
  if (!announcement) {
    return { status: 400, body: { error: "malformed announcement payload" } };
  }

  let sent = 0;
  for (const recipient of announcement.recipients) {
    await client.send({
      key: `announcement:${announcement.announcementId}:${recipient}`,
      channel: announcement.channel,
      recipient,
      subject: announcement.subject,
      body: announcement.body,
    });
    sent += 1;
  }

  return { status: 202, body: { accepted: sent } };
}
