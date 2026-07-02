import { describe, expect, it } from "vitest";
import { computeBackoffMs } from "../src/util/backoff";

describe("computeBackoffMs", () => {
  it("starts at half a second for the first retry", () => {
    expect(computeBackoffMs(1)).toBe(0.5);
  });

  it("doubles the delay on each subsequent attempt", () => {
    expect(computeBackoffMs(2)).toBe(1);
    expect(computeBackoffMs(3)).toBe(2);
    expect(computeBackoffMs(4)).toBe(4);
  });

  it("caps the delay at one minute", () => {
    expect(computeBackoffMs(10)).toBe(60);
    expect(computeBackoffMs(30)).toBe(60);
  });

  it("treats out-of-range attempts as the first attempt", () => {
    expect(computeBackoffMs(0)).toBe(0.5);
    expect(computeBackoffMs(-4)).toBe(0.5);
  });
});
