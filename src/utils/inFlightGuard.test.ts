import { describe, expect, it } from "vitest";
import { createInFlightGuard } from "./inFlightGuard";

/** A task the test settles by hand, to hold it in flight. */
const deferred = <T = void>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("createInFlightGuard", () => {
  it("ignores a second call while the first is still running (the double click)", async () => {
    const guard = createInFlightGuard();
    const first = deferred();
    let runs = 0;
    const task = () => {
      runs += 1;
      return first.promise;
    };

    const a = guard.run(task);
    const b = guard.run(task);

    expect(runs).toBe(1);
    expect(guard.isRunning()).toBe(true);
    first.resolve();
    await a;
    expect(await b).toBeUndefined();
  });

  it("lets the next call through once the first has finished", async () => {
    const guard = createInFlightGuard();
    let runs = 0;
    const task = async () => {
      runs += 1;
    };

    await guard.run(task);
    await guard.run(task);

    expect(runs).toBe(2);
    expect(guard.isRunning()).toBe(false);
  });

  it("returns what the task returned", async () => {
    expect(await createInFlightGuard().run(async () => 42)).toBe(42);
  });

  it("frees the guard when the task fails, and passes the failure on", async () => {
    const guard = createInFlightGuard();

    await expect(
      guard.run(async () => {
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");

    expect(guard.isRunning()).toBe(false);
    expect(await guard.run(async () => "ok")).toBe("ok");
  });

  it("frees the guard when the task throws before returning a promise", async () => {
    const guard = createInFlightGuard();

    await expect(
      guard.run(() => {
        throw new Error("sync boom");
      }),
    ).rejects.toThrow("sync boom");

    expect(guard.isRunning()).toBe(false);
  });

  it("tells a listener when it starts and stops running", async () => {
    const changes: boolean[] = [];
    const guard = createInFlightGuard((running) => changes.push(running));

    await guard.run(async () => undefined);
    await guard.run(async () => undefined);

    expect(changes).toEqual([true, false, true, false]);
  });
});
