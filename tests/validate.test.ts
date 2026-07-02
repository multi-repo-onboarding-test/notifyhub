import { describe, expect, it } from "vitest";
import {
  isChannel,
  isEmailAddress,
  isPhoneNumber,
  validateIngestPayload,
} from "../src/util/validate";

describe("isEmailAddress", () => {
  it("accepts a plain address", () => {
    expect(isEmailAddress("user@example.com")).toBe(true);
  });

  it("rejects strings without a domain", () => {
    expect(isEmailAddress("user@")).toBe(false);
    expect(isEmailAddress("not-an-address")).toBe(false);
  });
});

describe("isPhoneNumber", () => {
  it("accepts E.164 numbers", () => {
    expect(isPhoneNumber("+14155550123")).toBe(true);
  });

  it("rejects numbers without a country code", () => {
    expect(isPhoneNumber("4155550123")).toBe(false);
  });
});

describe("isChannel", () => {
  it("accepts known channels only", () => {
    expect(isChannel("email")).toBe(true);
    expect(isChannel("sms")).toBe(true);
    expect(isChannel("push")).toBe(true);
    expect(isChannel("fax")).toBe(false);
    expect(isChannel(42)).toBe(false);
  });
});

describe("validateIngestPayload", () => {
  it("shapes a valid payload into an event", () => {
    const { event, issues } = validateIngestPayload({
      key: "order-42",
      channel: "email",
      recipient: "user@example.com",
      subject: "Order shipped",
      body: "Your order is on the way.",
    });

    expect(issues).toEqual([]);
    expect(event).not.toBeNull();
    expect(event?.key).toBe("order-42");
    expect(event?.channel).toBe("email");
  });

  it("collects an issue per missing field", () => {
    const { event, issues } = validateIngestPayload({});

    expect(event).toBeNull();
    expect(issues.map((issue) => issue.field).sort()).toEqual([
      "body",
      "channel",
      "key",
      "recipient",
    ]);
  });

  it("rejects a recipient that does not match the channel", () => {
    const { event, issues } = validateIngestPayload({
      key: "order-43",
      channel: "sms",
      recipient: "user@example.com",
      body: "Your order is on the way.",
    });

    expect(event).toBeNull();
    expect(issues).toHaveLength(1);
    expect(issues[0]?.field).toBe("recipient");
  });

  it("rejects non-object payloads", () => {
    const { event, issues } = validateIngestPayload("nope");

    expect(event).toBeNull();
    expect(issues).toHaveLength(1);
  });
});
