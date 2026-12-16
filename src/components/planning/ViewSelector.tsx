import { CalendarToday, ViewDay, ViewWeek } from "@mui/icons-material";
import { ToggleButton, ToggleButtonGroup } from "@mui/material";
import type { ReactNode } from "react";

export type ViewMode = "calendar" | "day" | "week";

interface ViewSelectorProps {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
}

interface ViewOption {
  value: ViewMode;
  label: string;
  icon: ReactNode;
}

const VIEW_OPTIONS: ViewOption[] = [
  { value: "calendar", label: "Calendrier", icon: <CalendarToday fontSize="small" /> },
  { value: "week", label: "Semaine", icon: <ViewWeek fontSize="small" /> },
  { value: "day", label: "Jour", icon: <ViewDay fontSize="small" /> },
];

export const ViewSelector = ({
  setViewMode,
  viewMode,
}: ViewSelectorProps) => {
  return (
    <ToggleButtonGroup
      color="primary"
      size="small"
      exclusive
      aria-label="Mode d'affichage"
      value={viewMode}
      // `null` is a click on the active button: a view always stays selected.
      onChange={(_event, value: ViewMode | null) => {
        if (value) setViewMode(value);
      }}
    >
      {VIEW_OPTIONS.map((view) => (
        <ToggleButton key={view.value} value={view.value} sx={{ gap: 0.5, px: 2 }}>
          {view.icon} {view.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
};
