import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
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
  handleAssignEmployeesToTask: fn(),
  handleOpenDialog: fn(),
  handleDeleteTask: fn(),
};

/** Where a bar is drawn: its line is set by a style sheet, not by an inline style. */
const topOf = (element: HTMLElement) => element.getBoundingClientRect().top;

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
    const first = await screen.findByRole("button", { name: /^Ouverture magasin/ });
    const overlapping = await screen.findByRole("button", { name: /^Inventaire/ });

    await expect(topOf(overlapping)).toBeGreaterThan(topOf(first));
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

    await expect(topOf(afternoon)).toBe(topOf(morning));
  },
};

const oneTask = [task({ id: 1, name: "Vente", from: [9], to: [17] }, { Employees: team })];

/** Enter and Space on a bar's button run that button, not the bar's own "edit". */
export const KeyboardRunsTheFocusedAction: Story = {
  args: { schedules: oneTask },
  play: async ({ canvasElement, args }) => {
    const screen = within(canvasElement);

    (await screen.findByRole("button", { name: "Supprimer Vente" })).focus();
    await userEvent.keyboard("{Enter}");
    await expect(args.handleDeleteTask).toHaveBeenCalledTimes(1);

    screen.getByRole("button", { name: "Affecter des employés à Vente" }).focus();
    await userEvent.keyboard(" ");
    await expect(args.handleAssignEmployeesToTask).toHaveBeenCalledTimes(1);
    await expect(args.handleOpenDialog).not.toHaveBeenCalled();

    screen.getByRole("button", { name: /^Vente,/ }).focus();
    await userEvent.keyboard("{Enter}");
    await expect(args.handleOpenDialog).toHaveBeenCalledTimes(1);
  },
};

/** The tooltip hangs over the row, whose click creates a Task: a click on it must stay there. */
export const ClickingTheTooltipDoesNothing: Story = {
  args: { schedules: oneTask },
  play: async ({ canvasElement, args }) => {
    const screen = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.hover(await screen.findByRole("button", { name: /^Vente,/ }));
    const tooltip = await body.findByRole("tooltip", {}, { timeout: 3000 });
    await userEvent.click(tooltip.firstElementChild ?? tooltip);

    await expect(args.handleOpenDialog).not.toHaveBeenCalled();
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
