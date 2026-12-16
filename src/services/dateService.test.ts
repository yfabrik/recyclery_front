import rootDayjs from "dayjs";
import { describe, expect, it } from "vitest";
import { dayjs, weekdayLabel, weekDays } from "./dateService";

describe("weekdayLabel", () => {
  it("is French, Sunday first", () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(weekdayLabel)).toEqual([
      "Dimanche",
      "Lundi",
      "Mardi",
      "Mercredi",
      "Jeudi",
      "Vendredi",
      "Samedi",
    ]);
  });
});

describe("weekDays", () => {
  it("lists the French weekdays in lower case, Monday first", () => {
    expect(weekDays()).toEqual([
      "lundi",
      "mardi",
      "mercredi",
      "jeudi",
      "vendredi",
      "samedi",
      "dimanche",
    ]);
  });
});

describe("the exported dayjs", () => {
  // `@recyclerie/api` can bring its own dayjs (an `npm link` does), so this is the copy that needs French.
  it("formats in French on request", () => {
    expect(dayjs("2026-01-05").locale("fr").format("dddd D MMMM")).toBe("lundi 5 janvier");
  });

  it("keeps English as its default locale", () => {
    expect(dayjs("2026-01-05").format("dddd")).toBe("Monday");
  });

  it("does not change the default locale of the app's own dayjs", () => {
    expect(rootDayjs("2026-01-05").format("dddd")).toBe("Monday");
  });
});
