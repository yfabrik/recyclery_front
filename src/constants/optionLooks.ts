/** How the touch pickers can draw their options, with the user-facing name of each look. */
export const OPTION_LOOK_NAMES = {
  cards: "Cartes",
  tiles: "Tuiles",
} as const;

export type OptionLook = keyof typeof OPTION_LOOK_NAMES;

export const DEFAULT_OPTION_LOOK: OptionLook = "cards";

/** The look the switch button goes to from each look. */
export const NEXT_OPTION_LOOK = {
  cards: "tiles",
  tiles: "cards",
} as const satisfies Record<OptionLook, OptionLook>;

const isOptionLook = (value: unknown): value is OptionLook =>
  typeof value === "string" && Object.hasOwn(OPTION_LOOK_NAMES, value);

/** Reads a look from outside the types (device storage, Storybook globals). */
export const toOptionLook = (value: unknown): OptionLook =>
  isOptionLook(value) ? value : DEFAULT_OPTION_LOOK;
