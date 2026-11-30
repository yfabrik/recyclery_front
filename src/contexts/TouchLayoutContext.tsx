import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "touchLayout";
const CARD_LOOK_STORAGE_KEY = "touchCardLook";

/** How the touch pickers draw their options: vertical cards or horizontal tiles. */
export type CardLook = "cards" | "tiles";

interface TouchLayoutContextValue {
  isTouchLayout: boolean;
  toggleTouchLayout: () => void;
  cardLook: CardLook;
  toggleCardLook: () => void;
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

const readStoredCardLook = (): CardLook =>
  readStorage(CARD_LOOK_STORAGE_KEY) === "tiles" ? "tiles" : "cards";

export function TouchLayoutProvider({
  children,
  initialTouchLayout,
  initialCardLook,
}: {
  children: ReactNode;
  /** Overrides the value saved on the device (Storybook). */
  initialTouchLayout?: boolean;
  /** Overrides the value saved on the device (Storybook). */
  initialCardLook?: CardLook;
}) {
  const [isTouchLayout, setIsTouchLayout] = useState(
    () => initialTouchLayout ?? readStoredTouchLayout(),
  );
  const [cardLook, setCardLook] = useState(
    () => initialCardLook ?? readStoredCardLook(),
  );

  const toggleTouchLayout = useCallback(() => {
    setIsTouchLayout((prev) => {
      const next = !prev;
      writeStorage(STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  const toggleCardLook = useCallback(() => {
    setCardLook((prev) => {
      const next = prev === "cards" ? "tiles" : "cards";
      writeStorage(CARD_LOOK_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ isTouchLayout, toggleTouchLayout, cardLook, toggleCardLook }),
    [isTouchLayout, toggleTouchLayout, cardLook, toggleCardLook],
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
