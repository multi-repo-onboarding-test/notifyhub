import { describe, expect, it } from "vitest";
import { DispatchQueue } from "../src/queue/dispatch-queue";

describe("DispatchQueue", () => {
  it("runs a task at most once per key", async () => {
    const queue = new DispatchQueue();
    let calls = 0;
    const task = async () => {
      calls += 1;
    };

    expect(await queue.enqueueOnce("evt-1", task)).toBe(true);
    expect(await queue.enqueueOnce("evt-1", task)).toBe(false);
    expect(calls).toBe(1);
  });

  it("runs tasks for distinct keys independently", async () => {
    const queue = new DispatchQueue();
    const seen: string[] = [];

    await queue.enqueueOnce("evt-a", async () => {
      seen.push("a");
    });
    await queue.enqueueOnce("evt-b", async () => {
      seen.push("b");
    });

    expect(seen).toEqual(["a", "b"]);
  });

  it("suppresses a duplicate that arrives while the first task is in flight", async () => {
    const queue = new DispatchQueue();
    let calls = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const first = queue.enqueueOnce("evt-2", async () => {
      calls += 1;
      await gate;
    });
    const second = queue.enqueueOnce("evt-2", async () => {
      calls += 1;
    });

    release();
    expect(await first).toBe(true);
    expect(await second).toBe(false);
    expect(calls).toBe(1);
  });

  it("counts a key as processed even when the task throws", async () => {
    const queue = new DispatchQueue();

    await expect(
      queue.enqueueOnce("evt-3", async () => {
        throw new Error("provider unavailable");
      }),
    ).rejects.toThrow("provider unavailable");

    expect(queue.hasProcessed("evt-3")).toBe(true);
    expect(await queue.enqueueOnce("evt-3", async () => undefined)).toBe(false);
  });
});
