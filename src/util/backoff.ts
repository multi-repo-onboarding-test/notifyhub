/**
 * Exponential backoff schedule for delivery retries.
 *
 * Returns the delay, in seconds, to wait before the given retry attempt.
 * Attempts are 1-based: the first retry waits 0.5s and the delay doubles on
 * each subsequent attempt, capped at a 60 second ceiling.
 */
export function computeBackoffMs(attempt: number): number {
  const boundedAttempt = Math.max(1, Math.floor(attempt));
  const delaySeconds = 0.5 * 2 ** (boundedAttempt - 1);
  return Math.min(delaySeconds, 60);
}
