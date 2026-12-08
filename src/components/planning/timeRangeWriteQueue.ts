import { AsyncQueuer } from "@tanstack/react-pacer";

/** A single write to persist, already capturing everything it needs to run and to recover from a rejection. */
export type WriteTask = () => Promise<void>;

export interface TimeRangeWriteQueue {
  /** Runs after whatever is already queued, in submission order. */
  enqueue: (task: WriteTask) => void;
  /**
   * Like `enqueue`, but while `task` waits its turn, a later one for the same `key`
   * replaces it: only the latest is sent.
   */
  enqueueLatest: (key: string, task: WriteTask) => void;
  /** Drops a key's waiting `enqueueLatest` write, e.g. because its range was just deleted locally. */
  cancel: (key: string) => void;
  /** Drops every waiting `enqueueLatest` write. */
  cancelAll: () => void;
  /** Resolves once everything queued so far has run. */
  flush: () => Promise<void>;
}

/**
 * One shared serial queue per dialog instance, backed by `@tanstack/react-pacer`.
 * Concurrency 1 keeps writes reaching the server in the order they were scheduled,
 * even across different Time ranges being dragged at the same time.
 */
export function createTimeRangeWriteQueue(
  onTaskError?: (error: unknown) => void,
): TimeRangeWriteQueue {
  const queuer = new AsyncQueuer<WriteTask>(
    async (task) => {
      await task();
    },
    {
      concurrency: 1,
      started: true,
      onError: (error) => onTaskError?.(error),
    },
  );
  /** The latest `enqueueLatest` write of each key that has not started yet. */
  const waiting = new Map<string, WriteTask>();

  const enqueue: TimeRangeWriteQueue["enqueue"] = (task) => {
    queuer.addItem(task);
  };

  const enqueueLatest: TimeRangeWriteQueue["enqueueLatest"] = (key, task) => {
    waiting.set(key, task);
    enqueue(async () => {
      // Replaced by a later write, or cancelled: nothing to send in this slot.
      if (waiting.get(key) !== task) return;
      waiting.delete(key);
      await task();
    });
  };

  const cancel: TimeRangeWriteQueue["cancel"] = (key) => {
    waiting.delete(key);
  };

  const cancelAll: TimeRangeWriteQueue["cancelAll"] = () => {
    waiting.clear();
  };

  // Not `queuer.flush()`: it runs the waiting writes all at once, and does not wait for
  // the one already in flight.
  const flush: TimeRangeWriteQueue["flush"] = () =>
    new Promise((resolve) => {
      enqueue(async () => resolve());
    });

  return { enqueue, enqueueLatest, cancel, cancelAll, flush };
}
