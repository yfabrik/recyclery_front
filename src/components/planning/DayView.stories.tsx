import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import type { TaskModel } from "../../interfaces/Models";
import { EMPLOYEES, makeTask } from "../../stories/fixtures/employeeDay";
import { DayView } from "./DayView";

const task = (spec: Parameters<typeof makeTask>[0], overrides: Partial<TaskModel> = {}): TaskModel => ({
  ...makeTask(spec),
  ...overrides,
});

const team = [EMPLOYEES.lea, EMPLOYEES.karim];

const sampleSchedules: TaskModel[] = [
  task({ id: 1, name: "Ouverture magasin", from: [9], to: [12] }, { category: "vente", Employees: team }),
  // Overlaps "Ouverture magasin" and "Inventaire": each goes on its own line.
  task({ id: 2, name: "Inventaire", from: [10], to: [11, 30] }, { category: "vente", Employees: [EMPLOYEES.sophie] }),
  task({ id: 3, name: "Caisse", from: [11], to: [13] }, { category: "vente", Employees: [EMPLOYEES.marc] }),
  // Back to back with "Ouverture magasin" is fine on line 0; this one starts when "Caisse" ends.
  task({ id: 4, name: "Vente après-midi", from: [13, 30], to: [17] }, { category: "vente", Employees: team }),
  task({ id: 5, name: "Déchetterie A", from: [8], to: [10] }, { category: "point", collection_point_id: 1, Employees: [EMPLOYEES.karim] }),
  task({ id: 6, name: "Collecte", from: [14], to: [18, 30] }, { category: "collection", Employees: [] }),
  task({ id: 7, name: "Tri textile", from: [15], to: [16] }, { Employees: [EMPLOYEES.ines], status: "completed" }),
];

const handlers = {
  handleAssignEmployeesToTask: () => {},
  handleOpenDialog: () => {},
  handleDeleteTask: () => {},
};

const meta = {
  title: "Planning/DayView",
  component: DayView,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The day as a timeline: one row per activity, tasks placed on the hour axis. Overlapping tasks of a row take the next free line.",
      },
    },
  },
  args: {
    selectedDate: new Date("2026-01-15T12:00:00"),
    schedules: sampleSchedules,
    ...handlers,
  },
} satisfies Meta<typeof DayView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const screen = within(canvasElement);
    const top = (await screen.findByRole("button", { name: /^Ouverture magasin/ })).style.top;
    const overlapping = (await screen.findByRole("button", { name: /^Inventaire/ })).style.top;

    await expect(overlapping).not.toBe(top);
  },
};

export const BackToBackShareALine: Story = {
  args: {
    schedules: [
      task({ id: 1, name: "Matin", from: [9], to: [12] }, { Employees: team }),
      task({ id: 2, name: "Après-midi", from: [12], to: [17] }, { Employees: team }),
    ],
  },
  play: async ({ canvasElement }) => {
    const screen = within(canvasElement);
    const morning = await screen.findByRole("button", { name: /^Matin/ });
    const afternoon = await screen.findByRole("button", { name: /^Après-midi/ });

    await expect(afternoon.style.top).toBe(morning.style.top);
  },
};

export const OutsideUsualHours: Story = {
  args: {
    schedules: [task({ id: 1, name: "Livraison tôt", from: [6], to: [7, 30] }), task({ id: 2, name: "Nettoyage soir", from: [19], to: [21] })],
  },
};

export const EmptyDay: Story = {
  args: { schedules: [] },
};
