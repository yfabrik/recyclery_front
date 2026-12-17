import { describe, expect, it } from "vitest";
import type { TaskDto } from "@recyclerie/api/responses/tasks";
import { makeTask } from "../../../stories/fixtures/employeeDay";
import { assignLanes, groupActivityRows } from "./layout";

const win = (startHour: number, endHour: number) => ({ window: { start: startHour * 60, end: endHour * 60 } });
const lanesOf = (items: ReturnType<typeof win>[]) => assignLanes(items).items.map((item) => item.lane);

describe("assignLanes", () => {
  it("keeps tasks that do not overlap on the first line", () => {
    expect(lanesOf([win(8, 10), win(11, 12), win(14, 17)])).toEqual([0, 0, 0]);
  });

  it("moves a task that overlaps the one on line 0 to line 1", () => {
    const { items, laneCount } = assignLanes([win(8, 11), win(10, 12)]);

    expect(items.map((item) => item.lane)).toEqual([0, 1]);
    expect(laneCount).toBe(2);
  });

  it("lets back-to-back tasks share a line", () => {
    expect(lanesOf([win(8, 10), win(10, 12)])).toEqual([0, 0]);
  });

  it("tries line+1 until the task fits, and falls back to line 0 once it is free", () => {
    // 8-12 on 0, 9-10 on 1, 9:30-11 skips both busy lines, 12-13 is free on line 0 again.
    const { items, laneCount } = assignLanes([win(8, 12), win(9, 10), { window: { start: 570, end: 660 } }, win(12, 13)]);

    expect(items.map((item) => item.lane)).toEqual([0, 1, 2, 0]);
    expect(laneCount).toBe(3);
  });

  it("puts tasks that start together on different lines", () => {
    expect(lanesOf([win(9, 12), win(9, 11), win(9, 10)])).toEqual([0, 1, 2]);
  });

  it("lays out by start time whatever the input order, and returns items in input order", () => {
    const input = [win(10, 12), win(8, 11)];

    expect(lanesOf(input)).toEqual([1, 0]);
  });

  it("has no line for no task", () => {
    expect(assignLanes([])).toEqual({ items: [], laneCount: 0 });
  });
});

const withCategory = (task: TaskDto, overrides: Partial<TaskDto>): TaskDto => ({ ...task, ...overrides });

describe("groupActivityRows", () => {
  it("reads task times as Paris minutes (winter: UTC+1)", () => {
    const [row] = groupActivityRows([makeTask({ id: 1, name: "Tri", from: [8, 30], to: [11] })]);

    expect(row?.bars[0]?.window).toEqual({ start: 8 * 60 + 30, end: 11 * 60 });
  });

  it("gives one row per category and store, sales first", () => {
    const rows = groupActivityRows([
      makeTask({ id: 1, name: "Tri", from: [8], to: [10] }),
      withCategory(makeTask({ id: 2, name: "Vente", from: [9], to: [12] }), { category: "vente" }),
      withCategory(makeTask({ id: 3, name: "Vente nord", from: [9], to: [12], store: "nord" }), { category: "vente" }),
    ]);

    expect(rows.map((row) => row.title)).toEqual(["Magasin centre", "Magasin nord", "Magasin centre"]);
    expect(rows.map((row) => row.category)).toEqual(["vente", "vente", "custom"]);
  });

  it("groups collection point presences by point, titled with the task name", () => {
    const rows = groupActivityRows([
      withCategory(makeTask({ id: 1, name: "Déchetterie A", from: [8], to: [10] }), { category: "point", collection_point_id: 7 }),
      withCategory(makeTask({ id: 2, name: "Déchetterie A", from: [14], to: [16] }), { category: "point", collection_point_id: 7 }),
      withCategory(makeTask({ id: 3, name: "Déchetterie B", from: [8], to: [10] }), { category: "point", collection_point_id: 8 }),
    ]);

    expect(rows.map((row) => row.title)).toEqual(["Déchetterie A", "Déchetterie B"]);
    expect(rows[0]?.bars).toHaveLength(2);
  });

  it("counts tasks without anyone assigned", () => {
    const [row] = groupActivityRows([
      makeTask({ id: 1, name: "Tri", from: [8], to: [10] }),
      makeTask({ id: 2, name: "Tri bis", from: [8], to: [10] }),
    ]);

    expect(row?.unassigned).toBe(2);
  });

  it("stacks overlapping tasks of a row on separate lines", () => {
    const [row] = groupActivityRows([
      makeTask({ id: 1, name: "A", from: [8], to: [11] }),
      makeTask({ id: 2, name: "B", from: [10], to: [12] }),
      makeTask({ id: 3, name: "C", from: [12], to: [13] }),
    ]);

    expect(row?.bars.map((bar) => [bar.task.name, bar.lane])).toEqual([["A", 0], ["B", 1], ["C", 0]]);
    expect(row?.laneCount).toBe(2);
  });
});
