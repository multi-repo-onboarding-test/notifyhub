/**
 * At-most-once dispatch queue keyed by event key.
 *
 * Every delivery path in this service must route through
 * {@link DispatchQueue.enqueueOnce} so that retries and duplicate upstream
 * events cannot double-deliver a notification. The queue keeps an in-memory
 * set of pending keys and a store of processed keys; a key that is already
 * pending or has already completed is skipped.
 */
export class DispatchQueue {
  private readonly pending = new Set<string>();
  private readonly processed = new Set<string>();

  /**
   * Run `task` for `key` unless the key is already pending or processed.
   * Returns true when the task ran, false when it was suppressed as a
   * duplicate. The key counts as processed even if the task throws, so a
   * given key is attempted at most once.
   */
  async enqueueOnce(key: string, task: () => Promise<void>): Promise<boolean> {
    if (this.pending.has(key) || this.processed.has(key)) {
      return false;
    }
    this.pending.add(key);
    try {
      await task();
    } finally {
      this.processed.add(key);
      this.pending.delete(key);
    }
    return true;
  }

  hasProcessed(key: string): boolean {
    return this.processed.has(key);
  }

  get pendingCount(): number {
    return this.pending.size;
  }
}

/** Shared queue instance used by the dispatcher. */
export const defaultDispatchQueue = new DispatchQueue();
