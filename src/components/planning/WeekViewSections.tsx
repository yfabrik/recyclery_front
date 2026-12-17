import {
  LocalShipping,
  LocationOn,
  ShoppingCart,
  WbSunny,
} from "@mui/icons-material";
import { Box } from "@mui/material";
import { timeSlotOfMinutes, type WorkdayTimeSlotValue } from "../../constants/workdayTimeSlots";
import type { TaskModel } from "../../interfaces/Models";
import { categoryPalette } from "./planningTaskStyles";
import WeekTaskSection, {
  TaskCard,
  TaskCardContent,
} from "./weekView/WeekTaskSection";

interface WeekViewSectionsProps {
  schedules: TaskModel[];
  handleAssignEmployeesToTask: (e: TaskModel) => void;
  handleOpenDialog: (t: TaskModel | null, day?: Date) => void;
  handleDeleteTask: (t: TaskModel) => void;
  selectedDate: Date;
}

const WeekViewSections = ({
  schedules,
  handleAssignEmployeesToTask,
  handleOpenDialog,
  handleDeleteTask,
  selectedDate,
}: WeekViewSectionsProps) => {
  const wd = () => {
    const startOfWeek = new Date(selectedDate);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // Ajuster pour commencer le lundi
    startOfWeek.setDate(diff);

    const wd = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      wd.push(date);
    }
    return wd;
  };
  const weekDays = wd();

  const filteredSchedules = (
    category: TaskModel["category"] = "vente",
    slot: WorkdayTimeSlotValue,
  ) => {
    return (
      schedules?.filter((s) => {
        if (s.category != category) return false;
        const start = new Date(s.start_time);
        return timeSlotOfMinutes(start.getHours() * 60 + start.getMinutes()) === slot;
      }) || []
    );
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <WeekTaskSection
        title={
          <>
            <ShoppingCart sx={{ fontSize: 28, mr: 0.5 }} />
            Ventes
          </>
        }
        chipLabel={`${filteredSchedules("vente", "morning").length + filteredSchedules("vente", "afternoon").length
          } tâches`}
        chipSx={{ bgcolor: categoryPalette.vente.chipBg, color: categoryPalette.vente.main, fontWeight: "bold" }}
        cardColor={categoryPalette.vente.main}
        borderColor={categoryPalette.vente.main}
        rowLabels={["MATIN", "APRÈS-MIDI"]}
      >
        {weekDays.map((day) => {
          const daySchedules = filteredSchedules("vente", "morning").filter((schedule) => {
            const scheduleDate = new Date(schedule.scheduled_date);
            return (
              scheduleDate.getDate() === day.getDate() &&
              scheduleDate.getMonth() === day.getMonth() &&
              scheduleDate.getFullYear() === day.getFullYear()
            );
          });
          return (
            <TaskCard
              key={`m-${day.toISOString()}`}
              day={day}
              dayName={day.toLocaleString(undefined, { weekday: "long" })}
              cardColor={categoryPalette.vente.main}
              emptyText="Aucune tâche"
            >
              {daySchedules.map((schedule, j) => (
                <TaskCardContent
                  key={j}
                  schedule={schedule}
                  handleAssignEmployeesToTask={handleAssignEmployeesToTask}
                  handleOpenDialog={handleOpenDialog}
                  handleDeleteTask={handleDeleteTask}
                />
              ))}
            </TaskCard>
          );
        })}
        {weekDays.map((day) => {
          const daySchedules = filteredSchedules("vente", "afternoon").filter((schedule) => {
            const scheduleDate = new Date(schedule.scheduled_date);
            return (
              scheduleDate.getDate() === day.getDate() &&
              scheduleDate.getMonth() === day.getMonth() &&
              scheduleDate.getFullYear() === day.getFullYear()
            );
          });
          return (
            <TaskCard
              key={`a-${day.toISOString()}`}
              day={day}
              dayName={day.toLocaleString(undefined, { weekday: "long" })}
              cardColor={categoryPalette.vente.main}
              emptyText="Aucune tâche"
            >
              {daySchedules.map((schedule, j) => (
                <TaskCardContent
                  key={j}
                  schedule={schedule}
                  handleAssignEmployeesToTask={handleAssignEmployeesToTask}
                  handleOpenDialog={handleOpenDialog}
                  handleDeleteTask={handleDeleteTask}
                />
              ))}
            </TaskCard>
          );
        })}
      </WeekTaskSection>

      <WeekTaskSection
        title={
          <>
            <LocationOn sx={{ fontSize: 28, mr: 0.5 }} />
            Déchetteries
          </>
        }
        chipLabel={`${filteredSchedules("point", "morning").length + filteredSchedules("point", "afternoon").length} présences`}
        chipSx={{ bgcolor: categoryPalette.point.chipBg, color: categoryPalette.point.main, fontWeight: "bold" }}
        cardColor={categoryPalette.point.main}
        borderColor={categoryPalette.point.main}
        rowLabels={["MATIN", "APRÈS-MIDI"]}
      >
        {weekDays.map((day) => {
          const daySchedules = Array.isArray(schedules)
            ? filteredSchedules("point", "morning").filter((schedule) => {
              const scheduleDate = new Date(schedule.scheduled_date);
              return (
                scheduleDate.getDate() === day.getDate() &&
                scheduleDate.getMonth() === day.getMonth() &&
                scheduleDate.getFullYear() === day.getFullYear()
              );
            })
            : [];
          return (
            <TaskCard
              key={`m-${day.toISOString()}`}
              day={day}
              dayName={day.toLocaleString(undefined, { weekday: "long" })}
              cardColor={categoryPalette.point.main}
              emptyText="Aucune présence"
            >
              {daySchedules.map((schedule, j) => {
                return (
                  <TaskCardContent
                    key={j}
                    schedule={schedule}
                    handleAssignEmployeesToTask={handleAssignEmployeesToTask}
                    handleOpenDialog={handleOpenDialog}
                    handleDeleteTask={handleDeleteTask}
                  ></TaskCardContent>
                );
              })}
            </TaskCard>
          );
        })}

        {weekDays.map((day) => {
          const daySchedules = Array.isArray(schedules)
            ? filteredSchedules("point", "afternoon").filter((schedule) => {
              const scheduleDate = new Date(schedule.scheduled_date);
              return (
                scheduleDate.getDate() === day.getDate() &&
                scheduleDate.getMonth() === day.getMonth() &&
                scheduleDate.getFullYear() === day.getFullYear()
              );
            })
            : [];
          return (
            <TaskCard
              key={`a-${day.toISOString()}`}
              day={day}
              dayName={day.toLocaleString(undefined, { weekday: "long" })}
              cardColor={categoryPalette.point.main}
              emptyText="Aucune présence après-midi"
            >
              {daySchedules.map((schedule, j) => {
                return (
                  <TaskCardContent
                    key={j}
                    schedule={schedule}
                    handleAssignEmployeesToTask={handleAssignEmployeesToTask}
                    handleOpenDialog={handleOpenDialog}
                    handleDeleteTask={handleDeleteTask}
                  ></TaskCardContent>
                );
              })}
            </TaskCard>
          );
        })}
      </WeekTaskSection>

      <WeekTaskSection
        title={
          <>
            <WbSunny sx={{ fontSize: 28, mr: 0.5 }} />
            Tâches normales
          </>
        }
        chipLabel={`${filteredSchedules("custom", "morning").length + filteredSchedules("custom", "afternoon").length} tâches`}
        chipSx={{ bgcolor: categoryPalette.custom.chipBg, color: categoryPalette.custom.main, fontWeight: "bold" }}
        cardColor={categoryPalette.custom.main}
        borderColor={categoryPalette.custom.main}
        // showAddButton
        // onAddClick={(day) => handleOpenDialog(null, day)}
        rowLabels={["MATIN", "APRÈS-MIDI"]}
      >
        {weekDays.map((day) => {
          const daySchedules = Array.isArray(schedules)
            ? filteredSchedules("custom", "morning").filter((schedule) => {
              const scheduleDate = new Date(schedule.scheduled_date);
              return (
                scheduleDate.getDate() === day.getDate() &&
                scheduleDate.getMonth() === day.getMonth() &&
                scheduleDate.getFullYear() === day.getFullYear()
              );
            })
            : [];
          return (
            <TaskCard
              key={`m-${day.toISOString()}`}
              day={day}
              dayName={day.toLocaleString(undefined, { weekday: "long" })}
              cardColor={categoryPalette.custom.main}
              emptyText="Aucune tâche matin"
              showAddButton
              onAddClick={(day) => handleOpenDialog(null, day)}
            >
              {daySchedules.map((schedule, j) => {
                return (
                  <TaskCardContent
                    key={j}
                    schedule={schedule}
                    handleAssignEmployeesToTask={handleAssignEmployeesToTask}
                    handleOpenDialog={handleOpenDialog}
                    handleDeleteTask={handleDeleteTask}
                  ></TaskCardContent>
                );
              })}
            </TaskCard>
          );
        })}

        {weekDays.map((day) => {
          const daySchedules = Array.isArray(schedules)
            ? filteredSchedules("custom", "afternoon").filter((schedule) => {
              const scheduleDate = new Date(schedule.scheduled_date);
              return (
                scheduleDate.getDate() === day.getDate() &&
                scheduleDate.getMonth() === day.getMonth() &&
                scheduleDate.getFullYear() === day.getFullYear()
              );
            })
            : [];
          return (
            <TaskCard
              key={`a-${day.toISOString()}`}
              day={day}
              dayName={day.toLocaleString(undefined, { weekday: "long" })}
              cardColor={categoryPalette.custom.main}
              emptyText="Aucune tâche après-midi"
              showAddButton
              onAddClick={(day) => handleOpenDialog(null, day)}
            >
              {daySchedules.map((schedule, j) => {
                return (
                  <TaskCardContent
                    key={j}
                    schedule={schedule}
                    handleAssignEmployeesToTask={handleAssignEmployeesToTask}
                    handleOpenDialog={handleOpenDialog}
                    handleDeleteTask={handleDeleteTask}
                  ></TaskCardContent>
                );
              })}
            </TaskCard>
          );
        })}
      </WeekTaskSection>

      <WeekTaskSection
        title={
          <>
            <LocalShipping sx={{ fontSize: 28, mr: 0.5 }} />
            Logistique
          </>
        }
        chipLabel={`${filteredSchedules("collection", "morning").length + filteredSchedules("collection", "afternoon").length} lieux de collecte`}
        chipSx={{ bgcolor: categoryPalette.collection.chipBg, color: categoryPalette.collection.main, fontWeight: "bold" }}
        cardColor={categoryPalette.collection.main}
        borderColor={categoryPalette.collection.main}
        rowLabels={["MATIN", "APRÈS-MIDI"]}
      >
        {weekDays.map((day) => {
          const daySchedules = Array.isArray(schedules)
            ? filteredSchedules("collection", "morning").filter((schedule) => {
              const scheduleDate = new Date(schedule.scheduled_date);
              return (
                scheduleDate.getDate() === day.getDate() &&
                scheduleDate.getMonth() === day.getMonth() &&
                scheduleDate.getFullYear() === day.getFullYear()
              );
            })
            : [];
          return (
            <TaskCard
              key={`m-${day.toISOString()}`}
              day={day}
              dayName={day.toLocaleString(undefined, { weekday: "long" })}
              cardColor={categoryPalette.collection.main}
              emptyText="Aucun lieu de collecte"
            >
              {daySchedules.map((schedule, j) => {
                return (
                  <TaskCardContent
                    key={j}
                    schedule={schedule}
                    handleAssignEmployeesToTask={handleAssignEmployeesToTask}
                    handleOpenDialog={handleOpenDialog}
                    handleDeleteTask={handleDeleteTask}
                  ></TaskCardContent>
                );
              })}
            </TaskCard>
          );
        })}
     
        {weekDays.map((day) => {
          const daySchedules = Array.isArray(schedules)
            ? filteredSchedules("collection", "afternoon").filter((schedule) => {
              const scheduleDate = new Date(schedule.scheduled_date);
              return (
                scheduleDate.getDate() === day.getDate() &&
                scheduleDate.getMonth() === day.getMonth() &&
                scheduleDate.getFullYear() === day.getFullYear()
              );
            })
            : [];
          return (
            <TaskCard
              key={`a-${day.toISOString()}`}
              day={day}
              dayName={day.toLocaleString(undefined, { weekday: "long" })}
              cardColor={categoryPalette.collection.main}
              emptyText="Aucun lieu de collecte"
            >
              {daySchedules.map((schedule, j) => {
                return (
                  <TaskCardContent
                    key={j}
                    schedule={schedule}
                    handleAssignEmployeesToTask={handleAssignEmployeesToTask}
                    handleOpenDialog={handleOpenDialog}
                    handleDeleteTask={handleDeleteTask}
                  ></TaskCardContent>
                );
              })}
            </TaskCard>
          );
        })}
      </WeekTaskSection>
    </Box>
  );
};

export default WeekViewSections;
