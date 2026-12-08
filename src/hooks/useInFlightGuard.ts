import { useState } from "react";
import { createInFlightGuard } from "../utils/inFlightGuard";

/**
 * One submit at a time. `run(task)` ignores calls made while the previous task
 * is in flight (checked synchronously, so a double click cannot slip through
 * before React re-renders); `isRunning` disables the button meanwhile.
 */
export const useInFlightGuard = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [guard] = useState(() => createInFlightGuard(setIsRunning));
  return { run: guard.run, isRunning };
};
