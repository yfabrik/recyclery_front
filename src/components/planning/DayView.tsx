import { Delete, Edit, PersonAdd } from "@mui/icons-material";
import { Box, IconButton, Paper, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import type { MinuteWindow } from "@recyclerie/api/domain/timeRange";
import { useMemo } from "react";
import { getCategoryKey } from "../../constants/taskCategories";
import { getTaskPriorityLabel } from "../../constants/taskPriorities";
import { getTaskStatusLabel } from "../../constants/taskStatuses";
import type { TaskModel } from "../../interfaces/Models";
import { toIsoDate } from "../../services/dateService";
import { dayStripBounds, formatWindow, hourTicks } from "./employeeDay/dayModel";
import { formatMinutes } from "./taskAssignment/geometry";
import { groupActivityRows, type ActivityRow, type DayBar } from "./dayView/layout";
import { calendarTaskStyles, categoryStyles, getTaskVariant } from "./planningTaskStyles";

interface DayViewProps {
  schedules: TaskModel[];
  handleOpenDialog: (a?: TaskModel | null, b?: Date) => void;
  handleDeleteTask: (t: TaskModel) => void;
  selectedDate: Date;
  handleAssignEmployeesToTask: (e: TaskModel) => void;
}

const LABEL_WIDTH = 200;
const LANE_HEIGHT = 64;
const BAR_GAP = 4;
const MIN_BAR_PERCENT = 2;

const isDone = (task: TaskModel) => task.status === "completed" || task.status === "cancelled";

const tooltipText = (task: TaskModel, taskWindow: MinuteWindow) =>
  [
    task.name,
    `${formatWindow(taskWindow)} · ${task.Recyclery?.name ?? "Sans magasin"}`,
    [getTaskStatusLabel(task.status), task.priority ? getTaskPriorityLabel(task.priority) : null]
      .filter(Boolean)
      .join(" · "),
  ].join("\n");

/**
 * The day as a timeline: one row per activity, one bar per task placed on the hour axis.
 * Overlapping tasks of a row go on their own line instead of covering each other.
 */
export const DayView = ({
  handleOpenDialog,
  handleDeleteTask,
  schedules,
  selectedDate,
  handleAssignEmployeesToTask,
}: DayViewProps) => {
  const rows = useMemo(() => {
    const day = toIsoDate(selectedDate);
    const tasks = Array.isArray(schedules)
      ? schedules.filter((task) => toIsoDate(task.scheduled_date) === day)
      : [];
    return groupActivityRows(tasks);
  }, [schedules, selectedDate]);

  if (rows.length === 0) {
    return (
      <Box sx={{ textAlign: "center", py: 4, color: "text.secondary" }}>
        <Typography variant="body2">Aucune tâche programmée</Typography>
      </Box>
    );
  }

  const axis = dayStripBounds(rows.flatMap((row) => row.bars.map((bar) => bar.window)));
  const ticks = hourTicks(axis);
  const percent = (minute: number) => ((minute - axis.start) / (axis.end - axis.start)) * 100;

  return (
    <Paper variant="outlined" sx={{ p: 1.5, overflowX: "auto" }}>
      <Box sx={{ minWidth: 860, display: "grid", gridTemplateColumns: `${LABEL_WIDTH}px 1fr`, rowGap: 0.75 }}>
        <Box />
        <Box aria-hidden sx={{ position: "relative", height: 22, borderBottom: 1, borderColor: "divider" }}>
          {ticks.map((tick) => (
            <Typography
              key={tick}
              variant="caption"
              color="text.secondary"
              sx={{ position: "absolute", left: `${percent(tick)}%`, transform: "translateX(-50%)" }}
            >
              {formatMinutes(tick)}
            </Typography>
          ))}
        </Box>
        {rows.map((row) => (
          <ActivityRowView
            key={row.key}
            row={row}
            ticks={ticks.map(percent)}
            percent={percent}
            onAdd={() => handleOpenDialog(null, selectedDate)}
            onEdit={handleOpenDialog}
            onDelete={handleDeleteTask}
            onAssign={handleAssignEmployeesToTask}
          />
        ))}
      </Box>
    </Paper>
  );
};

interface ActivityRowViewProps {
  row: ActivityRow;
  /** Horizontal position (%) of each hour line. */
  ticks: number[];
  percent: (minute: number) => number;
  onAdd: () => void;
  onEdit: (task: TaskModel) => void;
  onDelete: (task: TaskModel) => void;
  onAssign: (task: TaskModel) => void;
}

const ActivityRowView = ({ row, ticks, percent, onAdd, onEdit, onDelete, onAssign }: ActivityRowViewProps) => {
  const accent = calendarTaskStyles[getTaskVariant({ category: row.category })].iconColor;

  return (
    <>
      <Box sx={{ pr: 1, pt: 0.75 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, fontWeight: 700, fontSize: "0.85rem" }}>
          <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: accent, flex: "none" }} />
          {row.title}
        </Box>
        <Typography variant="caption" color="text.secondary" component="div">
          {row.subtitle}
          {row.unassigned > 0 && (
            <Box component="span" sx={{ color: "error.main" }}>
              {" "}
              · {row.unassigned} sans personne
            </Box>
          )}
        </Typography>
      </Box>
      <Box
        onClick={onAdd}
        sx={{
          position: "relative",
          height: row.laneCount * LANE_HEIGHT + BAR_GAP,
          borderRadius: 1,
          bgcolor: "action.hover",
          cursor: "pointer",
        }}
      >
        {ticks.map((left) => (
          <Box
            key={left}
            aria-hidden
            sx={{ position: "absolute", top: 0, bottom: 0, left: `${left}%`, width: "1px", bgcolor: "divider" }}
          />
        ))}
        {row.bars.map((bar) => (
          <TaskBar
            key={bar.task.id}
            bar={bar}
            left={percent(bar.window.start)}
            width={percent(bar.window.end) - percent(bar.window.start)}
            onEdit={onEdit}
            onDelete={onDelete}
            onAssign={onAssign}
          />
        ))}
      </Box>
    </>
  );
};

interface TaskBarProps {
  bar: DayBar;
  left: number;
  width: number;
  onEdit: (task: TaskModel) => void;
  onDelete: (task: TaskModel) => void;
  onAssign: (task: TaskModel) => void;
}

const TaskBar = ({ bar, left, width, onEdit, onDelete, onAssign }: TaskBarProps) => {
  const { task, window: taskWindow, lane } = bar;
  const accent = calendarTaskStyles[getTaskVariant(task)].iconColor;
  const textColor = categoryStyles[getCategoryKey(task)].taskCss.color;
  const employees = task.Employees ?? [];
  const stop = (action: () => void) => (event: React.MouseEvent) => {
    event.stopPropagation();
    action();
  };

  return (
    <Tooltip
      title={<span style={{ whiteSpace: "pre-line" }}>{tooltipText(task, taskWindow)}</span>}
      enterDelay={600}
      // React bubbles a portal's clicks to the row, which would create a Task.
      slotProps={{ popper: { onClick: (event: React.MouseEvent) => event.stopPropagation() } }}
    >
      <Box
        role="button"
        tabIndex={0}
        aria-label={`${task.name}, ${formatWindow(taskWindow)}`}
        onClick={stop(() => onEdit(task))}
        onKeyDown={(event) => {
          // Keys pressed on the bar's own buttons belong to them.
          if (event.target !== event.currentTarget) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onEdit(task);
          }
        }}
        sx={{
          position: "absolute",
          top: lane * LANE_HEIGHT + BAR_GAP,
          height: LANE_HEIGHT - BAR_GAP,
          left: `${left}%`,
          width: `${Math.max(width, MIN_BAR_PERCENT)}%`,
          boxSizing: "border-box",
          cursor: "pointer",
          overflow: "hidden",
          px: 0.75,
          py: 0.5,
          borderLeft: `4px solid ${accent}`,
          borderRadius: 1,
          bgcolor: alpha(accent, 0.16),
          opacity: isDone(task) ? 0.55 : 1,
          fontSize: "0.78rem",
          "&:hover, &:focus-visible": { boxShadow: `0 0 0 1px ${accent}`, outline: "none" },
          "&:hover .bar-actions, &:focus-within .bar-actions": { opacity: 1 },
        }}
      >
        <Box sx={{ fontWeight: 700, color: textColor, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {task.name}
        </Box>
        <Box sx={{ color: "text.secondary", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {formatWindow(taskWindow)}
        </Box>
        <Box sx={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {employees.length === 0 ? (
            <Box component="span" sx={{ color: "error.main", fontWeight: 700 }}>
              Personne d'affecté
            </Box>
          ) : (
            employees.map((employee) => employee.prenom).join(", ")
          )}
        </Box>
        <BarActions task={task} onAssign={onAssign} onEdit={onEdit} onDelete={onDelete} stop={stop} />
      </Box>
    </Tooltip>
  );
};

interface BarActionsProps {
  task: TaskModel;
  onEdit: (task: TaskModel) => void;
  onDelete: (task: TaskModel) => void;
  onAssign: (task: TaskModel) => void;
  stop: (action: () => void) => (event: React.MouseEvent) => void;
}

/** Hover/focus actions of a bar: assign employees, edit, delete. */
const BarActions = ({ task, onEdit, onDelete, onAssign, stop }: BarActionsProps) => (
  <Box
    className="bar-actions"
    sx={{
      position: "absolute",
      top: 2,
      right: 2,
      display: "flex",
      opacity: 0,
      bgcolor: "background.paper",
      borderRadius: 1,
      transition: "opacity 0.15s",
    }}
  >
    <IconButton size="small" aria-label={`Affecter des employés à ${task.name}`} onClick={stop(() => onAssign(task))}>
      <PersonAdd sx={{ fontSize: 16 }} />
    </IconButton>
    <IconButton size="small" aria-label={`Modifier ${task.name}`} onClick={stop(() => onEdit(task))}>
      <Edit sx={{ fontSize: 16 }} />
    </IconButton>
    <IconButton size="small" color="error" aria-label={`Supprimer ${task.name}`} onClick={stop(() => onDelete(task))}>
      <Delete sx={{ fontSize: 16 }} />
    </IconButton>
  </Box>
);
