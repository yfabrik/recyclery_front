import type { Weekday } from "@recyclerie/api/enums";
import type { IsoDate } from "@recyclerie/api/primitives/zod";
import {
  dateFromWeekday,
  dayjs,
  startOfDay,
  toIsoDate,
  toIsoTime,
  weekday,
  WEEKDAYS_MONDAY_FIRST,
  weekdaySortKey,
} from "@recyclerie/api/domain/date";
import fr from "dayjs/locale/fr";

// A locale file registers itself on the dayjs sitting next to it, which is not always the one
// `@recyclerie/api` exports: an `npm link` of the api brings its own copy, and `.locale("fr")`
// then silently falls back to English. Register French on the copy used here; `isLocal` keeps
// the default locale unchanged.
dayjs.locale("fr", fr, true);

export {
  dateFromWeekday,
  dayjs,
  now,
  startOfDay,
  endOfDay,
  toIsoDate,
  toIsoTime,
  toIsoDateTime,
  combineDateAndTime,
  WEEKDAY_LABELS_FR,
  WEEKDAYS_MONDAY_FIRST,
  weekdaySortKey,
} from "@recyclerie/api/domain/date";

/** @deprecated Prefer `weekday` from `@recyclerie/api/domain/date` */
export const weekdayFromDate = weekday;

/** @deprecated Prefer `dateFromWeekday` from `@recyclerie/api/domain/date` */
export const nextDateForWeekday = dateFromWeekday;

const capitalize = (s: string) =>
  s.length === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1);

/** French Title Case weekday label via dayjs locale (0=Sunday … 6=Saturday). */
export const weekdayLabel = (n: Weekday | number): string =>
  // 1970-01-04 is a Sunday
  capitalize(dayjs("1970-01-04").locale("fr").add(n, "day").format("dddd"));

export const weekDays = () =>
  WEEKDAYS_MONDAY_FIRST.map((day) => weekdayLabel(day).toLowerCase());

export const weekDaysMap = () =>
  WEEKDAYS_MONDAY_FIRST.reduce((prev, current) => {
    return prev.set(current, weekdayLabel(current).toLowerCase());
  }, new Map<Weekday, string>());

export const weekDaysArray = () =>
  WEEKDAYS_MONDAY_FIRST.map((day) => ({
    key: day,
    value: day,
    label: weekdayLabel(day),
  }));

export const getDay = (n: number) => weekdayLabel(n);

/** Display DD/MM/YYYY in Europe/Paris (UI only). */
export const formatDate = (d: Date | string) => {
  const [y, m, day] = toIsoDate(d).split("-");
  return `${day}/${m}/${y}`;
};

/** Display HH:mm (UI only). */
export const formatTime = (d: Date) => toIsoTime(d);

/** Week (Monday–Sunday) containing the given date. Returns YYYY-MM-DD for API. */
export const getWeekRangeFromDate = (
  selectedDate: Date,
): { date_from: IsoDate; date_to: IsoDate } => {
  const d = startOfDay(selectedDate);
  const lundi = d.subtract(weekdaySortKey(d.day() as Weekday), "day");
  const dimanche = lundi.add(6, "day");
  return {
    date_from: toIsoDate(lundi.toDate()),
    date_to: toIsoDate(dimanche.toDate()),
  };
};
