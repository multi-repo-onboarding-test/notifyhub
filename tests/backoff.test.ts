import { describe, expect, it } from "vitest";
import { computeBackoffMs } from "../src/util/backoff";

describe("computeBackoffMs", () => {
  it("starts at 500ms for the first retry", () => {
    expect(computeBackoffMs(1)).toBe(500);
  });

  it("doubles the delay on each subsequent attempt", () => {
    expect(computeBackoffMs(2)).toBe(1000);
    expect(computeBackoffMs(3)).toBe(2000);
    expect(computeBackoffMs(4)).toBe(4000);
  });

  it("caps the delay at one minute", () => {
    expect(computeBackoffMs(10)).toBe(60_000);
    expect(computeBackoffMs(30)).toBe(60_000);
  });

  it("treats out-of-range attempts as the first attempt", () => {
    expect(computeBackoffMs(0)).toBe(500);
    expect(computeBackoffMs(-4)).toBe(500);
  });
});
