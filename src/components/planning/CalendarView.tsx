import { Box, ButtonBase, Paper, Typography } from "@mui/material";
import { useMemo } from "react";
import {
  TASK_CATEGORY_VALUES,
  type TaskCategoryValue,
} from "../../constants/taskCategories";
import type { TaskModel } from "../../interfaces/Models";
import {
  startOfDay,
  toIsoDate,
  WEEKDAY_LABELS_FR,
  WEEKDAYS_MONDAY_FIRST,
} from "../../services/dateService";
import { buildMonthDays, type MonthDay } from "../../services/planning/monthGrid";
import { calendarTaskStyles, getTaskVariant } from "./planningTaskStyles";

interface CalendarViewProps {
  schedules: TaskModel[];
  selectedDate: Date;
  onSelectDay: (date: Date) => void;
}

/** [singular, plural] of what a cell counts, per category. */
const COUNT_LABELS = {
  vente: ["vente", "ventes"],
  point: ["présence", "présences"],
  collection: ["collecte", "collectes"],
  custom: ["tâche", "tâches"],
} as const satisfies Record<TaskCategoryValue, readonly [string, string]>;

const countLabel = (n: number, category: TaskCategoryValue) =>
  `${n} ${COUNT_LABELS[category][n > 1 ? 1 : 0]}`;

const unassignedLabel = (n: number) => `${n} sans personne`;

const categoryColor = (category: TaskCategoryValue) =>
  calendarTaskStyles[getTaskVariant({ category })].iconColor;

/** "lundi 15 décembre": noon UTC is on the same calendar day everywhere. */
const DAY_LABEL = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** "lundi 15 décembre, 3 ventes, 1 sans personne": what a screen reader says for a cell. */
const cellLabel = (day: MonthDay) => {
  const parts = TASK_CATEGORY_VALUES.filter((c) => day.counts[c] > 0).map((c) =>
    countLabel(day.counts[c], c),
  );
  if (day.unassigned > 0) parts.push(unassignedLabel(day.unassigned));
  return `${DAY_LABEL.format(new Date(`${day.date}T12:00:00Z`))}, ${
    parts.length > 0 ? parts.join(", ") : "aucune tâche"
  }`;
};

/**
 * Noon in Paris on `day`: the same calendar day whether a caller reads it in Paris or in the
 * browser's own time zone.
 */
const dayToDate = (day: MonthDay) =>
  startOfDay(day.date).add(12, "hour").toDate();

export const CalendarView = ({
  schedules,
  selectedDate,
  onSelectDay,
}: CalendarViewProps) => {
  const days = useMemo(
    () =>
      buildMonthDays({
        date: selectedDate,
        tasks: schedules,
        today: toIsoDate(new Date()),
      }),
    [schedules, selectedDate],
  );

  return (
    <Paper variant="outlined" sx={{ p: 1.25, overflowX: "auto" }}>
      <Box
        sx={{
          minWidth: 720,
          display: "grid",
          gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
          gap: 0.75,
        }}
      >
        {WEEKDAYS_MONDAY_FIRST.map((weekday) => (
          <Typography
            key={weekday}
            variant="caption"
            sx={{ fontWeight: 700, color: "text.secondary", px: 0.5 }}
          >
            {WEEKDAY_LABELS_FR[weekday]}
          </Typography>
        ))}
        {days.map((day) => (
          <DayCell key={day.date} day={day} onSelect={() => onSelectDay(dayToDate(day))} />
        ))}
      </Box>
    </Paper>
  );
};

const DayCell = ({ day, onSelect }: { day: MonthDay; onSelect: () => void }) => (
  <ButtonBase
    onClick={onSelect}
    aria-label={cellLabel(day)}
    aria-current={day.isToday ? "date" : undefined}
    sx={{
      minHeight: 92,
      p: 0.75,
      border: 1,
      borderColor: day.isToday ? "primary.main" : "divider",
      borderRadius: 1,
      bgcolor: "background.paper",
      opacity: day.isCurrentMonth ? 1 : 0.5,
      display: "flex",
      flexDirection: "column",
      alignItems: "stretch",
      justifyContent: "flex-start",
      gap: 0.4,
      textAlign: "left",
      "&:hover": { bgcolor: "action.hover" },
      "&.Mui-focusVisible": {
        outline: 2,
        outlineStyle: "solid",
        outlineColor: "primary.main",
        outlineOffset: 1,
      },
    }}
  >
    <Box
      sx={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "space-between",
        columnGap: 0.5,
        fontWeight: 700,
        color: day.isToday ? "primary.main" : "text.primary",
      }}
    >
      <span>{day.dayOfMonth}</span>
      {day.unassigned > 0 && (
        <Typography
          variant="caption"
          color="error"
          sx={{ fontWeight: 700, whiteSpace: "nowrap" }}
        >
          {unassignedLabel(day.unassigned)}
        </Typography>
      )}
    </Box>
    {TASK_CATEGORY_VALUES.map((category) => (
      <CategoryCount key={category} category={category} n={day.counts[category]} />
    ))}
  </ButtonBase>
);

/** A coloured dot and "2 ventes"; nothing when the category has no Task that day. */
const CategoryCount = ({ category, n }: { category: TaskCategoryValue; n: number }) =>
  n === 0 ? null : (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 0.75,
        fontSize: "0.75rem",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <Box
        aria-hidden
        sx={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          flex: "none",
          bgcolor: categoryColor(category),
        }}
      />
      {countLabel(n, category)}
    </Box>
  );
