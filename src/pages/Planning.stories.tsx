/**
 * The Planning page with a tiny in-memory server (`stories/fakeAxios`): checks that the Store
 * filter narrows the page's own Task list but never reaches the Employee day dialog.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { isoDateSchema, isoDateTimeSchema, isoTimeSchema } from "@recyclerie/api/primitives/zod";
import type { EmployeeDto } from "@recyclerie/api/responses/employees";
import type { EmployeeWorkdayDto } from "@recyclerie/api/responses/employeeWorkdays";
import type { TaskDto } from "@recyclerie/api/responses/tasks";
import { useEffect, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { apiError, installFakeServer, ok, restoreAxios } from "../stories/fakeAxios";
import { EMPLOYEES, karimDay, makeTask } from "../stories/fixtures/employeeDay";
import { mockStores } from "../stories/fixtures/stores";
import { dayjs, getWeekRangeFromDate, WEEKDAYS_MONDAY_FIRST } from "../services/dateService";
import Planning from "./Planning";

const CREATED = isoDateTimeSchema("date").parse("2026-01-01T00:00:00.000Z");

/** Works every morning and afternoon, both weeks: shows on every day card whatever today is. */
const withWorkdays = (employee: EmployeeDto): EmployeeDto => ({
  ...employee,
  EmployeeWorkdays: WEEKDAYS_MONDAY_FIRST.flatMap((day) =>
    (["week1", "week2"] as const).flatMap((week) =>
      (["morning", "afternoon"] as const).map(
        (slot, index): EmployeeWorkdayDto => ({
          id: employee.id * 1000 + day * 10 + index + (week === "week2" ? 100 : 0),
          employee_id: employee.id,
          day_of_week: day,
          time_slot: slot,
          is_working: true,
          start_time: isoTimeSchema("heure").parse(slot === "morning" ? "08:00" : "13:00"),
          end_time: isoTimeSchema("heure").parse(slot === "morning" ? "12:00" : "17:00"),
          notes: null,
          week,
          createdAt: CREATED,
          updatedAt: CREATED,
        }),
      ),
    ),
  ),
});

const lea = withWorkdays(EMPLOYEES.lea);
const karim = withWorkdays(EMPLOYEES.karim);
// Karim belongs to both Stores, Léa to the first one only.
const [centre, nord] = mockStores;
const STORES = [
  { ...centre, employees: [lea, karim] },
  { ...nord, employees: [karim] },
];

/** A sale of `store` on the Monday of the current week, the week the page opens on. */
const mondaySale = (id: number, name: string, store: "centre" | "nord"): TaskDto => {
  const monday = getWeekRangeFromDate(new Date()).date_from;
  const at = (time: string) => isoDateTimeSchema("date").parse(`${monday}T${time}:00.000Z`);
  return {
    ...makeTask({ id, name, from: [9], to: [12], store }),
    category: "vente",
    scheduled_date: at("00:00"),
    start_time: at("08:00"),
    end_time: at("11:00"),
  };
};

const SALES = [mondaySale(1, "Vente du centre", "centre"), mondaySale(2, "Vente du nord", "nord")];

interface StoryWrapperProps {
  /** Called with the query params of every `GET /api/tasks` (the page's own Task list). */
  onTasksRequest: (params: unknown) => void;
  /** Called with the query params of every `GET /api/employees/:id/tasks` (the day dialog). */
  onEmployeeTasksRequest: (params: unknown) => void;
}

function StoryWrapper({ onTasksRequest, onEmployeeTasksRequest }: StoryWrapperProps) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  // Installed synchronously during the first render: see `stories/fakeAxios`.
  useState(() => {
    installFakeServer({
      get: (url, config) => {
        if (url === "/api/recycleries") return ok(STORES);
        if (url === "/api/employees") return ok([lea, karim]);
        if (url === "/api/vacations") return ok([]);
        if (url === "/api/tasks") {
          onTasksRequest(config?.params);
          return ok(SALES);
        }
        const employeeTasks = /^\/api\/employees\/(\d+)\/tasks$/.exec(url);
        if (employeeTasks) {
          onEmployeeTasksRequest(config?.params);
          const date = isoDateSchema("date").parse(config?.params?.date_from);
          return ok({ employee_id: Number(employeeTasks[1]), days: [{ ...karimDay, date }] });
        }
        return apiError(404, `Unhandled GET ${url}`);
      },
    });
    return null;
  });
  useEffect(() => restoreAxios, []);

  return (
    <QueryClientProvider client={queryClient}>
      <Planning />
    </QueryClientProvider>
  );
}

const meta = {
  title: "Pages/Planning",
  component: StoryWrapper,
  parameters: { layout: "fullscreen" },
  args: { onTasksRequest: fn(), onEmployeeTasksRequest: fn() },
} satisfies Meta<typeof StoryWrapper>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Plain page: no Store selected. */
export const Default: Story = {};

/**
 * Filter the page on the second Store, then on both: the page's own Task list and presence
 * header follow the selection. The Employee day dialog does not: it carries the displayed
 * week's Monday as `date_from == date_to` and nothing else, with or without a filter.
 */
export const StoreFilterDoesNotChangeTheDayRequest: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const monday = getWeekRangeFromDate(new Date()).date_from;
    const dayRequest = { date_from: monday, date_to: monday };
    const karimButtons = () => canvas.findAllByRole("button", { name: /^Voir les tâches de Karim Benali le / });
    const leaButtons = () => canvas.queryAllByRole("button", { name: /^Voir les tâches de Léa Martin le / });
    const dialog = () => within(body.getByRole("dialog"));
    const closeDialog = async () => {
      await userEvent.click(dialog().getByRole("button", { name: "Fermer" }));
      await waitFor(() => expect(body.queryByRole("dialog")).not.toBeInTheDocument());
    };
    const toggleStore = async (name: string) => {
      await userEvent.click(canvas.getAllByRole("combobox")[0]);
      await userEvent.click(await body.findByRole("option", { name }));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body.queryByRole("listbox")).not.toBeInTheDocument());
    };

    // 1. No Store filter: both Stores' Tasks show. Open Karim's Monday.
    await expect(await canvas.findByText("Vente du centre")).toBeInTheDocument();
    await expect(canvas.getByText("Vente du nord")).toBeInTheDocument();
    await userEvent.click((await karimButtons())[0]);
    await expect(await dialog().findByRole("heading", { name: "Tâches assignées (1)" })).toBeInTheDocument();
    await expect(args.onEmployeeTasksRequest).toHaveBeenNthCalledWith(1, dayRequest);
    await closeDialog();

    // 2. Second Store only: the first Store's Task and its only Employee leave the page.
    await toggleStore(nord.name);
    await expect(canvas.queryByText("Vente du centre")).not.toBeInTheDocument();
    await expect(canvas.getByText("Vente du nord")).toBeInTheDocument();
    await expect(leaButtons()).toHaveLength(0);

    // 3. Karim is still on that Store's header: open Monday again. Same bare request.
    await userEvent.click((await karimButtons())[0]);
    await expect(await dialog().findByRole("heading", { name: "Tâches assignées (1)" })).toBeInTheDocument();
    await waitFor(() => expect(args.onEmployeeTasksRequest).toHaveBeenNthCalledWith(2, dayRequest));
    await closeDialog();

    // 4. Both Stores: everything is back, and the header names the two.
    await toggleStore(centre.name);
    await expect(canvas.getByText("Vente du centre")).toBeInTheDocument();
    await expect(canvas.getByText("Vente du nord")).toBeInTheDocument();
    await expect(leaButtons().length).toBeGreaterThan(0);
    await expect(
      canvas.getByText(`Magasins sélectionnés: ${centre.name}, ${nord.name}`),
    ).toBeInTheDocument();
    await expect(canvas.getByRole("link", { name: "Imprimer la semaine" })).toHaveAttribute(
      "href",
      expect.stringMatching(/&store_id=2&store_id=1$/),
    );
  },
};

/** Switching views changes nothing above the view selector, so it stays where it was. */
export const ViewSelectorStaysInPlace: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findAllByRole("button", { name: /^Voir les tâches de Léa Martin le / });
    const selectorTop = () =>
      canvas.getByRole("group", { name: "Mode d'affichage" }).getBoundingClientRect().top + window.scrollY;
    const inWeekView = selectorTop();

    for (const name of ["Calendrier", "Jour", "Semaine"]) {
      await userEvent.click(canvas.getByRole("button", { name }));
      await expect(selectorTop()).toBe(inWeekView);
    }
  },
};

/** A day opened from the month view is the date a new Task starts on. */
export const NewTaskStartsOnTheShownDay: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    // A day of the current month that is not today.
    const day = dayjs().date(dayjs().date() === 10 ? 11 : 10);
    const cell = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(day.toDate());

    await userEvent.click(canvas.getByRole("button", { name: "Calendrier" }));
    await userEvent.click(await canvas.findByRole("button", { name: new RegExp(`^${cell},`) }));
    await userEvent.click(canvas.getByRole("button", { name: "Nouvelle Tâche" }));

    const dialog = await body.findByRole("dialog");
    await expect(within(dialog).getByDisplayValue(day.format("DD/MM/YYYY"))).toBeInTheDocument();
  },
};
