import { config } from "../config";
import { sendEmail } from "../providers/email";
import { sendPush } from "../providers/push";
import { sendSms } from "../providers/sms";
import type { DeliveryPayload, ProviderResult } from "../types";
import { computeBackoffMs } from "../util/backoff";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callProvider(payload: DeliveryPayload): Promise<ProviderResult> {
  switch (payload.channel) {
    case "email":
      return sendEmail(payload);
    case "sms":
      return sendSms(payload);
    case "push":
      return sendPush(payload);
  }
}

/**
 * Low-level fan-out to the provider adapters, retrying transient failures
 * with exponential backoff. Application code should not call this module
 * directly; deliveries are expected to go through the dispatcher so that
 * duplicate suppression applies.
 */
export async function deliverToProvider(payload: DeliveryPayload): Promise<ProviderResult> {
  let lastResult: ProviderResult = { ok: false, retryable: true, detail: "not attempted" };
  for (let attempt = 1; attempt <= config.maxDeliveryAttempts; attempt += 1) {
    lastResult = await callProvider(payload);
    if (lastResult.ok || lastResult.retryable === false) {
      return lastResult;
    }
    if (attempt < config.maxDeliveryAttempts) {
      await sleep(computeBackoffMs(attempt) * 1000);
    }
  }
  return lastResult;
}
