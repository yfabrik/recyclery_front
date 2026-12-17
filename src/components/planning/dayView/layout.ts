import { overlap, type MinuteWindow } from "@recyclerie/api/domain/timeRange";
import type { TaskDto } from "@recyclerie/api/responses/tasks";
import { getCategoryKey, getTaskCategoryLabel, TASK_CATEGORY_VALUES } from "../../../constants/taskCategories";
import { taskMinuteWindow } from "../employeeDay/dayModel";
import type { CategoryKey } from "../planningTaskStyles";

/**
 * Puts each item on the first line where it overlaps nobody, trying line 0, then 1, then 2...
 * Items that merely touch (one ends when the next starts) share a line.
 * Returned in input order; `laneCount` is the number of lines used.
 */
export const assignLanes = <T extends { window: MinuteWindow }>(
  items: readonly T[],
): { items: (T & { lane: number })[]; laneCount: number } => {
  const lanes: MinuteWindow[][] = [];
  const laneOf = new Map<T, number>();
  // Stable sort: tasks that start together keep their input order.
  const byStart = [...items].sort((a, b) => a.window.start - b.window.start);

  for (const item of byStart) {
    let lane = 0;
    while (lanes[lane]?.some((placed) => overlap(placed, item.window))) lane++;
    (lanes[lane] ??= []).push(item.window);
    laneOf.set(item, lane);
  }

  return {
    items: items.map((item) => ({ ...item, lane: laneOf.get(item) ?? 0 })),
    laneCount: lanes.length,
  };
};

export interface DayBar {
  task: TaskDto;
  window: MinuteWindow;
  lane: number;
}

/** One line of the day: a category at a store, or one collection point. */
export interface ActivityRow {
  key: string;
  category: CategoryKey;
  title: string;
  subtitle: string;
  bars: DayBar[];
  laneCount: number;
  /** Tasks of the row with nobody assigned. */
  unassigned: number;
}

const rowKeyOf = (task: TaskDto, category: CategoryKey): string =>
  category === "point"
    ? `point-${task.collection_point_id ?? task.name}`
    : `${category}-${task.store_id ?? "none"}`;

/** The day's tasks as rows (one per activity), each task already placed on a line. */
export const groupActivityRows = (tasks: readonly TaskDto[]): ActivityRow[] => {
  const groups = new Map<string, { head: Omit<ActivityRow, "bars" | "laneCount" | "unassigned">; tasks: TaskDto[] }>();

  for (const task of tasks) {
    const category = getCategoryKey(task);
    const key = rowKeyOf(task, category);
    const group = groups.get(key);
    if (group) {
      group.tasks.push(task);
      continue;
    }
    const store = task.Recyclery?.name ?? "Sans magasin";
    groups.set(key, {
      head: {
        key,
        category,
        title: category === "point" ? task.name : store,
        subtitle: category === "point" ? `${getTaskCategoryLabel(category)} · ${store}` : getTaskCategoryLabel(category),
      },
      tasks: [task],
    });
  }

  return [...groups.values()]
    .map(({ head, tasks: rowTasks }) => {
      const { items, laneCount } = assignLanes(
        rowTasks.map((task) => ({ task, window: taskMinuteWindow(task) })),
      );
      return {
        ...head,
        bars: items,
        laneCount,
        unassigned: rowTasks.filter((task) => !task.Employees?.length).length,
      };
    })
    .sort(
      (a, b) =>
        TASK_CATEGORY_VALUES.indexOf(a.category) - TASK_CATEGORY_VALUES.indexOf(b.category) ||
        a.title.localeCompare(b.title),
    );
};
