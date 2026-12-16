import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import type { EmployeeModel, TaskModel } from "../../interfaces/Models";
import { toIsoDate } from "../../services/dateService";
import { CalendarView } from "./CalendarView";

const nowIso = new Date().toISOString();

const marie: EmployeeModel = {
  id: 1,
  nom: "Dupont",
  prenom: "Marie",
  isActive: true,
  phone: null,
  email: null,
  createdAt: nowIso,
  updatedAt: nowIso,
};

const task = (
  id: number,
  scheduledDate: string,
  category: TaskModel["category"],
  employees: EmployeeModel[],
): TaskModel => ({
  id,
  createdAt: nowIso,
  updatedAt: nowIso,
  name: `Tâche ${id}`,
  description: null,
  category,
  priority: null,
  required_skills: null,
  location: null,
  equipment_needed: null,
  hourly_rate: null,
  scheduled_date: scheduledDate,
  start_time: `${scheduledDate.slice(0, 10)}T09:00:00.000Z`,
  end_time: `${scheduledDate.slice(0, 10)}T12:00:00.000Z`,
  notes: null,
  status: null,
  schedule_id: null,
  store_id: 1,
  collection_point_id: null,
  day_of_week: null,
  Employees: employees,
});

// February 2026 starts on a Sunday: the grid begins on Monday 26 January.
const sampleSchedules: TaskModel[] = [
  task(1, "2026-02-10T08:00:00.000Z", "vente", [marie]),
  task(2, "2026-02-10T13:00:00.000Z", "vente", []),
  task(3, "2026-02-10T08:00:00.000Z", "point", [marie]),
  task(4, "2026-02-12T08:00:00.000Z", "collection", [marie]),
  task(5, "2026-01-27T08:00:00.000Z", "custom", [marie]),
];

const meta = {
  title: "Planning/CalendarView",
  component: CalendarView,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Month grid of the planning: one button per day with the number of Tasks per category and how many have nobody assigned. Selecting a day opens it in the day view.",
      },
    },
  },
  args: {
    selectedDate: new Date("2026-02-10T12:00:00.000Z"),
    schedules: sampleSchedules,
    onSelectDay: fn(),
  },
} satisfies Meta<typeof CalendarView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const screen = within(canvasElement);

    await expect(screen.getAllByRole("button")).toHaveLength(42);
    // The leading days of the previous month are part of the grid and carry their Tasks.
    await expect(
      screen.getByRole("button", { name: "mardi 27 janvier, 1 tâche" }),
    ).toBeInTheDocument();

    const busyDay = screen.getByRole("button", {
      name: "mardi 10 février, 2 ventes, 1 présence, 1 sans personne",
    });
    await userEvent.click(busyDay);

    await expect(args.onSelectDay).toHaveBeenCalledTimes(1);
    const selected = (args.onSelectDay as ReturnType<typeof fn>).mock.calls[0]?.[0] as Date;
    await expect(toIsoDate(selected)).toBe("2026-02-10");
  },
};

export const EmptyMonth: Story = {
  args: {
    schedules: [],
  },
};
