import type { SxProps, Theme } from "@mui/material";
import { amber, blue, green, lightGreen, orange, purple } from "@mui/material/colors";
import { alpha } from "@mui/material/styles";
import {
  TASK_CATEGORY_VALUES,
  type TaskCategoryValue,
} from "../../constants/taskCategories";

export type TaskVariant = "opening" | "presence" | "default" | "collection";

export type CategoryKey = TaskCategoryValue;

export interface TaskCss {
  color: string;
  fontSize: string;
  fontWeight: string | number;
  border: string;
  bgColor: string;
}

export interface CategoryStyle {
  card: Record<string, unknown> & { "&:hover": Record<string, string> };
  task: Record<string, unknown>;
  taskCss: TaskCss;
}

interface CategoryPalette {
  /** Accent: task border and hover shadows. */
  main: string;
  text: string;
  icon: string;
  cardBg: string;
  cardBorder: string;
  /** Card hover and task background. */
  tint: string;
  /** Task hover background. */
  strong: string;
  chipBg: string;
  chipBorder: string;
}

export const categoryPalette: Record<CategoryKey, CategoryPalette> = {
  vente: {
    main: green[500],
    text: green[800],
    icon: green[500],
    cardBg: lightGreen[50],
    cardBorder: green[100],
    tint: "#e8f5e8",
    strong: "#d4edda",
    chipBg: "#e8f5e8",
    chipBorder: green[500],
  },
  point: {
    main: orange[500],
    text: orange[900],
    icon: orange[500],
    cardBg: amber[50],
    cardBorder: "#ffcc02",
    tint: orange[50],
    strong: orange[100],
    chipBg: orange[50],
    chipBorder: "#ffcc02",
  },
  custom: {
    main: blue[500],
    text: blue[800],
    icon: blue[700],
    cardBg: blue[50],
    cardBorder: blue[200],
    tint: blue[100],
    strong: blue[200],
    chipBg: blue[50],
    chipBorder: blue[500],
  },
  collection: {
    main: purple[500],
    text: purple[800],
    icon: purple[500],
    cardBg: purple[50],
    cardBorder: purple[200],
    tint: purple[100],
    strong: purple[200],
    chipBg: purple[50],
    chipBorder: purple[500],
  },
};

const buildCategoryStyle = (
  colors: CategoryPalette,
  font: Pick<TaskCss, "fontSize" | "fontWeight"> = {
    fontSize: "0.65rem",
    fontWeight: "bold",
  },
): CategoryStyle => ({
  card: {
    backgroundColor: colors.cardBg,
    border: `1px solid ${colors.cardBorder}`,
    "&:hover": {
      backgroundColor: colors.tint,
      boxShadow: `0 2px 8px ${alpha(colors.main, 0.2)}`,
    },
  },
  task: {
    backgroundColor: colors.tint,
    border: `2px solid ${colors.main}`,
    borderLeft: `4px solid ${colors.main}`,
    "&:hover": {
      backgroundColor: colors.strong,
      transform: "translateY(-2px)",
      boxShadow: `0 4px 8px ${alpha(colors.main, 0.3)}`,
    },
  },
  taskCss: {
    ...font,
    color: colors.text,
    border: `1px solid ${colors.chipBorder}`,
    bgColor: colors.chipBg,
  },
});

/**
 * Single source of truth for task card styles (default rules from WeekTaskSection).
 * Used by DayView, CalendarView, and WeekTaskSection.
 */
export const categoryStyles: Record<CategoryKey, CategoryStyle> = {
  vente: buildCategoryStyle(categoryPalette.vente),
  point: buildCategoryStyle(categoryPalette.point, {
    fontSize: "0.7rem",
    fontWeight: "medium",
  }),
  custom: buildCategoryStyle(categoryPalette.custom),
  collection: buildCategoryStyle(categoryPalette.collection),
};

const CATEGORY_KEYS: CategoryKey[] = [...TASK_CATEGORY_VALUES];

export const getCategoryKey = (schedule: { category: string }): CategoryKey => {
  const c = schedule.category;
  return CATEGORY_KEYS.includes(c as CategoryKey) ? (c as CategoryKey) : "custom";
};

export const getTaskVariant = (schedule: { category: string }): TaskVariant =>
  schedule.category === "vente"
    ? "opening"
    : schedule.category === "point"
      ? "presence"
      : schedule.category === "collection"
        ? "collection" :
        "default";

/**
 * Card-level styles per task variant (for DayView).
 * Default = custom (blue) from WeekTaskSection.
 */
export const taskCardStyles: Record<TaskVariant, SxProps<Theme>> = {
  opening: categoryStyles.vente.task as SxProps<Theme>,
  presence: categoryStyles.point.task as SxProps<Theme>,
  default: categoryStyles.custom.task as SxProps<Theme>,
  collection: categoryStyles.collection.task as SxProps<Theme>,
};

interface CalendarTaskStyle {
  box: SxProps<Theme>;
  typography: SxProps<Theme>;
  iconColor: string;
}

const buildCalendarTaskStyle = (key: CategoryKey): CalendarTaskStyle => {
  const { card, taskCss } = categoryStyles[key];
  return {
    box: {
      p: 1,
      borderRadius: 1,
      cursor: "pointer",
      transition: "all 0.2s",
      ...card,
      "&:hover": { ...card["&:hover"], transform: "translateY(-1px)" },
    },
    typography: { color: taskCss.color, fontSize: "0.75rem" },
    iconColor: categoryPalette[key].icon,
  };
};

/**
 * Calendar cell task styles: box sx, typography sx, iconColor (for CalendarView).
 * Default = custom (blue) from WeekTaskSection.
 */
export const calendarTaskStyles: Record<TaskVariant, CalendarTaskStyle> = {
  opening: buildCalendarTaskStyle("vente"),
  presence: buildCalendarTaskStyle("point"),
  collection: buildCalendarTaskStyle("collection"),
  default: buildCalendarTaskStyle("custom"),
};
