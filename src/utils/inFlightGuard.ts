/**
 * Lets one task run at a time: a call made while the previous one is still in
 * flight is ignored, which is what a double click on a submit button needs.
 * Unlike a debounce it adds no delay, and the second click is dropped however
 * long the first request takes.
 *
 * `onChange` hears when it starts and stops running (the hook feeds a React
 * state with it, so the button can show it is busy).
 */
export const createInFlightGuard = (onChange?: (running: boolean) => void) => {
  let running = false;
  const setRunning = (value: boolean) => {
    running = value;
    onChange?.(value);
  };

  return {
    isRunning: () => running,

    /** Runs `task`, or returns `undefined` right away when one is already running. */
    async run<T>(task: () => Promise<T>): Promise<T | undefined> {
      if (running) return undefined;
      setRunning(true);
      try {
        return await task();
      } finally {
        setRunning(false);
      }
    },
  };
};
