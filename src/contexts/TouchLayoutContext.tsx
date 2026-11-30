import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  NEXT_OPTION_LOOK,
  toOptionLook,
  type OptionLook,
} from "../constants/optionLooks";

const STORAGE_KEY = "touchLayout";
const OPTION_LOOK_STORAGE_KEY = "touchCardLook";

interface TouchLayoutContextValue {
  isTouchLayout: boolean;
  toggleTouchLayout: () => void;
  optionLook: OptionLook;
  toggleOptionLook: () => void;
}

const TouchLayoutContext = createContext<TouchLayoutContextValue | null>(null);

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

const readStoredTouchLayout = () => readStorage(STORAGE_KEY) === "true";

const readStoredOptionLook = () => toOptionLook(readStorage(OPTION_LOOK_STORAGE_KEY));

export function TouchLayoutProvider({
  children,
  initialTouchLayout,
  initialOptionLook,
}: {
  children: ReactNode;
  /** Overrides the value saved on the device (Storybook). */
  initialTouchLayout?: boolean;
  /** Overrides the value saved on the device (Storybook). */
  initialOptionLook?: OptionLook;
}) {
  const [isTouchLayout, setIsTouchLayout] = useState(
    () => initialTouchLayout ?? readStoredTouchLayout(),
  );
  const [optionLook, setOptionLook] = useState(
    () => initialOptionLook ?? readStoredOptionLook(),
  );

  const toggleTouchLayout = useCallback(() => {
    setIsTouchLayout((prev) => {
      const next = !prev;
      writeStorage(STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  const toggleOptionLook = useCallback(() => {
    setOptionLook((prev) => {
      const next = NEXT_OPTION_LOOK[prev];
      writeStorage(OPTION_LOOK_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ isTouchLayout, toggleTouchLayout, optionLook, toggleOptionLook }),
    [isTouchLayout, toggleTouchLayout, optionLook, toggleOptionLook],
  );

  return (
    <TouchLayoutContext.Provider value={value}>
      {children}
    </TouchLayoutContext.Provider>
  );
}

export function useTouchLayout() {
  const context = useContext(TouchLayoutContext);
  if (!context) {
    throw new Error("useTouchLayout must be used within TouchLayoutProvider");
  }
  return context;
}
