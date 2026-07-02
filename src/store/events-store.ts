import { readFileSync, writeFileSync } from "node:fs";
import type { DeliveryStatus, NotificationEvent } from "../types";

export interface DeliveryRecord {
  event: NotificationEvent;
  status: DeliveryStatus;
  providerMessageId?: string;
  updatedAt: string;
}

export interface DigestBatch {
  recipient: string;
  lines: string[];
}

/**
 * Tracks the last known delivery state for each notification event, plus the
 * queue of pending digest items. State lives in memory and can be
 * snapshotted to disk across process restarts.
 */
export class EventsStore {
  private readonly records = new Map<string, DeliveryRecord>();
  private readonly digestItems = new Map<string, string[]>();

  put(event: NotificationEvent): void {
    this.records.set(event.key, {
      event,
      status: "queued",
      updatedAt: new Date().toISOString(),
    });
  }

  setStatus(key: string, status: DeliveryStatus, providerMessageId?: string): void {
    const record = this.records.get(key);
    if (!record) {
      return;
    }
    record.status = status;
    record.updatedAt = new Date().toISOString();
    if (providerMessageId !== undefined) {
      record.providerMessageId = providerMessageId;
    }
  }

  get(key: string): DeliveryRecord | undefined {
    return this.records.get(key);
  }

  listByStatus(status: DeliveryStatus): DeliveryRecord[] {
    return [...this.records.values()].filter((record) => record.status === status);
  }

  addDigestItem(recipient: string, line: string): void {
    const lines = this.digestItems.get(recipient) ?? [];
    lines.push(line);
    this.digestItems.set(recipient, lines);
  }

  drainDigestItems(): DigestBatch[] {
    const batches = [...this.digestItems.entries()].map(([recipient, lines]) => ({
      recipient,
      lines,
    }));
    this.digestItems.clear();
    return batches;
  }

  saveTo(filePath: string): void {
    const snapshot = {
      records: [...this.records.entries()],
      digestItems: [...this.digestItems.entries()],
    };
    writeFileSync(filePath, JSON.stringify(snapshot), "utf8");
  }

  loadFrom(filePath: string): void {
    const snapshot = JSON.parse(readFileSync(filePath, "utf8")) as {
      records: Array<[string, DeliveryRecord]>;
      digestItems: Array<[string, string[]]>;
    };
    this.records.clear();
    for (const [key, record] of snapshot.records) {
      this.records.set(key, record);
    }
    this.digestItems.clear();
    for (const [recipient, lines] of snapshot.digestItems) {
      this.digestItems.set(recipient, lines);
    }
  }
}

/** Shared store instance. */
export const eventsStore = new EventsStore();
