import { config } from "../config";
import { dispatchNotification } from "../notify/dispatcher";
import { eventsStore, type DigestBatch } from "../store/events-store";
import type { NotificationEvent } from "../types";
import { computeBackoffMs } from "../util/backoff";

type Scheduler = (callback: () => void, delayMs: number) => void;

const MAX_RETRY_ATTEMPTS = 3;

/**
 * Periodic job that flushes queued digest items into a single email per
 * recipient. When a run fails it re-schedules itself with exponential
 * backoff before giving up for the current window.
 */
export class DigestJob {
  private retryAttempt = 0;

  constructor(
    private readonly scheduler: Scheduler = (callback, delayMs) => {
      setTimeout(callback, delayMs);
    },
  ) {}

  /** Schedule the next periodic run. */
  start(): void {
    this.scheduler(() => {
      void this.run().finally(() => this.start());
    }, config.digestIntervalMinutes * 60_000);
  }

  async run(): Promise<void> {
    try {
      const batches = eventsStore.drainDigestItems();
      for (const batch of batches) {
        await dispatchNotification(this.buildDigestEvent(batch));
      }
      this.retryAttempt = 0;
    } catch (error) {
      console.error("digest run failed", error);
      this.scheduleRetry();
    }
  }

  private scheduleRetry(): void {
    this.retryAttempt += 1;
    if (this.retryAttempt > MAX_RETRY_ATTEMPTS) {
      this.retryAttempt = 0;
      return;
    }
    const delayMs = computeBackoffMs(this.retryAttempt);
    this.scheduler(() => {
      void this.run();
    }, delayMs);
  }

  private buildDigestEvent(batch: DigestBatch): NotificationEvent {
    const day = new Date().toISOString().slice(0, 10);
    return {
      key: `digest:${batch.recipient}:${day}`,
      channel: "email",
      recipient: batch.recipient,
      subject: `Your NotifyHub digest for ${day}`,
      body: batch.lines.join("\n"),
    };
  }
}
