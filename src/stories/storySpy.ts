import { fn, type Mock } from "storybook/test";

/** Any callback a spy can stand in for (the constraint of `fn`). */
type Callback = NonNullable<Parameters<typeof fn>[0]>;

/**
 * A spy that a story's `render` creates and its `play` reads back, typed by the callback it
 * stands in for, so `play` needs no cast. Each render creates a fresh one.
 */
export const storySpy = <T extends Callback>(name: string) => {
  let current: Mock<T> | undefined;
  return {
    /** A fresh spy for the story being rendered. */
    create: (): Mock<T> => {
      current = fn<T>().mockName(name);
      return current;
    },
    /** The spy of the story being played. */
    get: (): Mock<T> => {
      if (!current) {
        throw new Error(`No ${name} spy: the story's render did not create it`);
      }
      return current;
    },
  };
};

/** The first argument of the spy's first call; fails the play test when it was not called. */
export const firstCallArg = <T extends Callback>(
  spy: Mock<T>,
): Parameters<T>[0] => {
  const [call] = spy.mock.calls;
  if (!call) throw new Error(`${spy.getMockName()} was not called`);
  return call[0];
};
