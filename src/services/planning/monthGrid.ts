import type { IsoDate } from "@recyclerie/api/primitives/zod";
import { eachIsoDate } from "@recyclerie/api/domain/date";
import { toIsoDate } from "../dateService";
import { TASK_CATEGORY_VALUES, type TaskCategoryValue } from "../../constants/taskCategories";
import { getCategoryKey } from "../../components/planning/planningTaskStyles";

/** A month grid is always six Monday-first weeks. */
const MONTH_GRID_DAYS = 42;

/** What a month cell needs of a Task listed with `include=user`. */
export interface MonthTask {
  scheduled_date: string;
  category: string;
  Employees?: readonly unknown[] | undefined;
}

export interface MonthDay {
  date: IsoDate;
  dayOfMonth: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  /** Tasks of the day per category; every category is present, possibly at 0. */
  counts: Record<TaskCategoryValue, number>;
  /** Tasks of the day with nobody assigned. */
  unassigned: number;
}

const emptyCounts = () =>
  Object.fromEntries(TASK_CATEGORY_VALUES.map((category) => [category, 0])) as Record<TaskCategoryValue, number>;

/**
 * The Paris calendar days a month grid shows: from the Monday of the week holding the 1st,
 * for six weeks. The day maths run on UTC midnights so a DST change cannot shift a day.
 */
export const monthGridRange = (date: Date | string): { date_from: IsoDate; date_to: IsoDate } => {
  const [year, month] = toIsoDate(date).split("-").map(Number) as [number, number];
  const mondayOffset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const dayOfGrid = (index: number) =>
    toIsoDate(new Date(Date.UTC(year, month - 1, 1 - mondayOffset + index)));
  return { date_from: dayOfGrid(0), date_to: dayOfGrid(MONTH_GRID_DAYS - 1) };
};

/**
 * The 42 cells of the month holding `date`. A Task counts for the Paris day of its `scheduled_date`;
 * Tasks outside the grid are ignored.
 */
export const buildMonthDays = ({
  date,
  tasks,
  today,
}: {
  date: Date | string;
  tasks: readonly MonthTask[];
  today: IsoDate;
}): MonthDay[] => {
  const month = toIsoDate(date).slice(0, 7);
  const { date_from, date_to } = monthGridRange(date);

  const tasksByDay = new Map<IsoDate, MonthTask[]>();
  for (const task of tasks) {
    const day = toIsoDate(task.scheduled_date);
    const dayTasks = tasksByDay.get(day);
    if (dayTasks) dayTasks.push(task);
    else tasksByDay.set(day, [task]);
  }

  return eachIsoDate(date_from, date_to).map((day) => {
    const counts = emptyCounts();
    let unassigned = 0;
    for (const task of tasksByDay.get(day) ?? []) {
      counts[getCategoryKey(task)] += 1;
      if ((task.Employees?.length ?? 0) === 0) unassigned += 1;
    }
    return {
      date: day,
      dayOfMonth: Number(day.slice(8, 10)),
      isCurrentMonth: day.startsWith(month),
      isToday: day === today,
      counts,
      unassigned,
    };
  });
};
