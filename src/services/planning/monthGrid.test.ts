import { isoDateSchema } from "@recyclerie/api/primitives/zod";
import { describe, expect, it } from "vitest";
import { buildMonthDays, monthGridRange, type MonthTask } from "./monthGrid";

const date = (value: string) => isoDateSchema("date").parse(value);

// Paris is UTC+1 in January and UTC+2 in June.
const task = (scheduledDate: string, category: string, employees: number): MonthTask => ({
  scheduled_date: scheduledDate,
  category,
  Employees: Array.from({ length: employees }, (_, id) => ({ id })),
});

describe("monthGridRange", () => {
  it("starts on the Monday of the week holding the 1st and spans 42 days", () => {
    // 2026-01-01 is a Thursday.
    expect(monthGridRange("2026-01-15T10:00:00.000Z")).toEqual({
      date_from: date("2025-12-29"),
      date_to: date("2026-02-08"),
    });
  });

  it("starts on the 1st itself when it is a Monday", () => {
    // 2026-06-01 is a Monday.
    expect(monthGridRange("2026-06-20T10:00:00.000Z").date_from).toBe(date("2026-06-01"));
  });

  it("starts six days before the 1st when it is a Sunday", () => {
    // 2026-02-01 is a Sunday: the grid starts on Monday 2026-01-26, not on 2026-02-02.
    expect(monthGridRange("2026-02-10T10:00:00.000Z")).toEqual({
      date_from: date("2026-01-26"),
      date_to: date("2026-03-08"),
    });
  });

  it("is not shifted by the DST change inside the grid", () => {
    // Paris moves to summer time on 2026-03-29.
    expect(monthGridRange("2026-03-10T10:00:00.000Z")).toEqual({
      date_from: date("2026-02-23"),
      date_to: date("2026-04-05"),
    });
  });
});

describe("buildMonthDays", () => {
  const today = date("2026-01-15");
  const build = (tasks: MonthTask[]) => buildMonthDays({ date: "2026-01-15T10:00:00.000Z", tasks, today });

  it("returns 42 consecutive days from the grid start", () => {
    const days = build([]);

    expect(days).toHaveLength(42);
    expect(days[0]?.date).toBe(date("2025-12-29"));
    expect(days[41]?.date).toBe(date("2026-02-08"));
  });

  it("flags the days of the selected month and today", () => {
    const days = build([]);

    expect(days.filter((day) => day.isCurrentMonth).map((day) => day.dayOfMonth)).toEqual(
      Array.from({ length: 31 }, (_, index) => index + 1),
    );
    expect(days.filter((day) => day.isToday).map((day) => day.date)).toEqual([today]);
  });

  it("counts the Tasks of a day per category", () => {
    const days = build([
      task("2026-01-12T08:00:00.000Z", "vente", 1),
      task("2026-01-12T08:00:00.000Z", "vente", 2),
      task("2026-01-12T08:00:00.000Z", "point", 1),
      task("2026-01-13T08:00:00.000Z", "collection", 1),
    ]);

    expect(days.find((day) => day.date === date("2026-01-12"))?.counts).toEqual({
      vente: 2,
      point: 1,
      collection: 0,
      custom: 0,
    });
    expect(days.find((day) => day.date === date("2026-01-13"))?.counts.collection).toBe(1);
  });

  it("counts a Task of an unknown category as custom", () => {
    const days = build([task("2026-01-12T08:00:00.000Z", "something-else", 1)]);

    expect(days.find((day) => day.date === date("2026-01-12"))?.counts.custom).toBe(1);
  });

  it("counts the Tasks nobody is assigned to, whether Employees is empty or missing", () => {
    const days = build([
      task("2026-01-12T08:00:00.000Z", "vente", 0),
      { scheduled_date: "2026-01-12T08:00:00.000Z", category: "point" },
      task("2026-01-12T08:00:00.000Z", "custom", 1),
    ]);

    expect(days.find((day) => day.date === date("2026-01-12"))?.unassigned).toBe(2);
  });

  it("puts a Task on its Paris day, even when its UTC day differs", () => {
    // 23:30 UTC on the 12th is 00:30 on the 13th in Paris.
    const days = build([task("2026-01-12T23:30:00.000Z", "vente", 1)]);

    expect(days.find((day) => day.date === date("2026-01-12"))?.counts.vente).toBe(0);
    expect(days.find((day) => day.date === date("2026-01-13"))?.counts.vente).toBe(1);
  });

  it("ignores the Tasks outside the grid", () => {
    const days = build([task("2026-03-01T08:00:00.000Z", "vente", 1)]);

    expect(days.every((day) => day.counts.vente === 0)).toBe(true);
  });
});
