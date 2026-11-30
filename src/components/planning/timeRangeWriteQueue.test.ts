import { describe, expect, it, vi } from "vitest";
import { createTimeRangeWriteQueue } from "./timeRangeWriteQueue";

/** A promise the test settles itself, standing in for a request in flight. */
const deferred = () => {
  let resolve: () => void = () => {};
  const promise = new Promise<void>((settle) => {
    resolve = settle;
  });
  return { promise, resolve: () => resolve() };
};

describe("createTimeRangeWriteQueue", () => {
  it("sends edits to different ranges in submission order", async () => {
    const order: string[] = [];
    const queue = createTimeRangeWriteQueue();

    queue.enqueueLatest("range-1", async () => {
      order.push("a");
    });
    queue.enqueueLatest("range-2", async () => {
      order.push("b");
    });

    await queue.flush();

    expect(order).toEqual(["a", "b"]);
  });

  it("sends only the latest of the writes waiting for the same range", async () => {
    const order: number[] = [];
    const queue = createTimeRangeWriteQueue();
    const request = deferred();
    // Holds the queue, as a slow request would.
    queue.enqueue(() => request.promise);

    for (const value of [1, 2, 3]) {
      queue.enqueueLatest("range-1", async () => {
        order.push(value);
      });
    }

    request.resolve();
    await queue.flush();

    expect(order).toEqual([3]);
  });

  it("a rejected write still lets the task revert, and later writes keep running", async () => {
    const revert = vi.fn();
    const after = vi.fn();
    const queue = createTimeRangeWriteQueue();

    queue.enqueue(async () => {
      try {
        await Promise.reject(new Error("conflict"));
      } catch {
        revert();
      }
    });
    queue.enqueue(async () => {
      after();
    });

    await queue.flush();

    expect(revert).toHaveBeenCalledTimes(1);
    expect(after).toHaveBeenCalledTimes(1);
  });

  it("reports a task that throws without catching, without breaking the queue", async () => {
    const onTaskError = vi.fn();
    const after = vi.fn();
    const queue = createTimeRangeWriteQueue(onTaskError);

    queue.enqueue(async () => {
      throw new Error("boom");
    });
    queue.enqueue(async () => {
      after();
    });

    await queue.flush();

    expect(onTaskError).toHaveBeenCalledTimes(1);
    expect(after).toHaveBeenCalledTimes(1);
  });

  it("flush waits for the write in flight and those queued behind it, one at a time", async () => {
    const order: string[] = [];
    const queue = createTimeRangeWriteQueue();
    queue.enqueue(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      order.push("in flight");
    });
    queue.enqueue(async () => {
      order.push("queued");
    });

    await queue.flush();

    expect(order).toEqual(["in flight", "queued"]);
  });

  it("cancel drops a waiting write for that key", async () => {
    const write = vi.fn(async () => {});
    const queue = createTimeRangeWriteQueue();
    const request = deferred();
    queue.enqueue(() => request.promise);

    queue.enqueueLatest("range-1", write);
    queue.cancel("range-1");

    request.resolve();
    await queue.flush();

    expect(write).not.toHaveBeenCalled();
  });
});
