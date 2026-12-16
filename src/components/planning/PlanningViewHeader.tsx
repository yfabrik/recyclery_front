import {
  Add,
  ArrowBackIos,
  ArrowForwardIos,
  CalendarToday,
} from "@mui/icons-material";
import { Box, Button, IconButton, Typography } from "@mui/material";
import { getWeekNumber } from "@recyclerie/api/domain/date";
import type { ReactNode } from "react";
import { ViewSelector, type ViewMode } from "./ViewSelector";

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export type NavigationType = "month" | "day" | "week";
export type { ViewMode };

interface PlanningViewHeaderProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  selectedDate: Date;
  onDateChange: (date: Date) => void;
  onNewTask: () => void;
  // Optional: Custom date display
  customDateDisplay?: ReactNode;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

/**
 * Reusable header component for planning views (Calendar, Day, Week)
 * Automatically determines title and navigation type based on viewMode
 */
export const PlanningViewHeader = ({
  viewMode,
  onViewModeChange,
  selectedDate,
  onDateChange,
  onNewTask,
  customDateDisplay,
}: PlanningViewHeaderProps) => {
  // Automatically determine configuration based on viewMode
  const getViewConfig = () => {
    switch (viewMode) {
      case "calendar":
        return {
          title: "Vue mois",
          navigationType: "month" as NavigationType,
        };
      case "week":
        return {
          title: "Vue Semaine",
          navigationType: "week" as NavigationType,
        };
      case "day":
        return {
          title: "Vue Jour",
          navigationType: "day" as NavigationType,
        };
    }
  };

  const { title, navigationType } = getViewConfig();
  const handlePrevious = () => {
    let newDate: Date;
    switch (navigationType) {
      case "month":
        newDate = new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth() - 1,
        );
        break;
      case "day":
        newDate = new Date(selectedDate.getTime() - 24 * 60 * 60 * 1000);
        break;
      case "week":
        newDate = new Date(selectedDate.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
    }
    onDateChange(newDate);
  };

  const handleNext = () => {
    let newDate: Date;
    switch (navigationType) {
      case "month":
        newDate = new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth() + 1,
        );
        break;
      case "day":
        newDate = new Date(selectedDate.getTime() + 24 * 60 * 60 * 1000);
        break;
      case "week":
        newDate = new Date(selectedDate.getTime() + 7 * 24 * 60 * 60 * 1000);
        break;
    }
    onDateChange(newDate);
  };

  const getDateDisplay = () => {
    if (customDateDisplay) {
      return customDateDisplay;
    }

    switch (navigationType) {
      case "month": {
        return (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mx: 2 }}>
            <CalendarToday sx={{ color: "#666", fontSize: 20 }} />
            <Typography variant="h5" sx={{ color: "#333", fontWeight: "bold" }}>
              {selectedDate.toLocaleString(undefined, { month: "long" })} {selectedDate.getFullYear()}
            </Typography>
          </Box>
        );
      }
      case "day":
        return (
          <Typography variant="h5" sx={{ color: "#333", fontWeight: "bold" }}>
            {selectedDate.toLocaleDateString("fr-FR", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </Typography>
        );
      case "week": {
        const startOfWeek = new Date(selectedDate);
        const day = startOfWeek.getDay();
        const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
        startOfWeek.setDate(diff);
        const endOfWeek = new Date(new Date(startOfWeek).setDate(startOfWeek.getDate() + 6))
        // const weekNumber = dayjs(selectedDate).week()
        const weekNumber = getWeekNumber(selectedDate)

        // const weekDays = [];
        // for (let i = 0; i < 7; i++) {
        //   const date = new Date(startOfWeek);
        //   date.setDate(startOfWeek.getDate() + i);
        //   weekDays.push(date);
        // }

        return (
          <Typography variant="h5" sx={{ color: "#333", fontWeight: "bold" }}>
            Semaine ({weekNumber}) du {startOfWeek.toLocaleDateString("fr-FR")} au{" "}
            {endOfWeek.toLocaleDateString("fr-FR")}
          </Typography>
        );
      }
    }
  };

  return (
    <Box sx={{ mb: 4 }}>
      <Typography
        variant="h4"
        component="h1"
        sx={{
          fontWeight: "bold",
          color: "#333",
        }}
      >
        {title}
      </Typography>

      {/* Navigation and Actions */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          // Room for a date on three lines, so that a wrapping date does not move the buttons.
          minHeight: 80,
          mb: 3,
        }}
      >
        {/* Navigation Controls */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <IconButton
            onClick={handlePrevious}
            sx={{
              bgcolor: "#f5f5f5",
              "&:hover": { bgcolor: "#e0e0e0" },
              width: 40,
              height: 40,
            }}
          >
            <ArrowBackIos fontSize="small" />
          </IconButton>

          {getDateDisplay()}

          <IconButton
            onClick={handleNext}
            sx={{
              bgcolor: "#f5f5f5",
              "&:hover": { bgcolor: "#e0e0e0" },
              width: 40,
              height: 40,
            }}
          >
            <ArrowForwardIos fontSize="small" />
          </IconButton>
        </Box>

        {/* Actions */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={onNewTask}
            // sx={{
            //   bgcolor: "#4caf50",
            //   "&:hover": { bgcolor: "#45a049" },
            //   px: 3,
            //   py: 1.5,
            //   borderRadius: "20px",
            // }}
          >
            Nouvelle Tâche
          </Button>

          {/* View Selector */}
          <ViewSelector viewMode={viewMode} setViewMode={onViewModeChange} />
        </Box>
      </Box>
    </Box>
  );
};
