import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { CashSession, TransactionModel } from "../../interfaces/Models";
import { mockCategories } from "../../stories/fixtures";
import axiosInstance from "../../services/api/axios";
import { getSaleHistoryFilterFormDefaults } from "../../services/schema/sale";
import { SalesHistory } from "./SalesHistory";

const nowIso = new Date().toISOString();

const activeSession: CashSession = {
  id: 101,
  createdAt: nowIso,
  updatedAt: nowIso,
  opening_amount: 100,
  closing_amount: null,
  expected_amount: null,
  difference_amount: 0,
  status: "open",
  notes: null,
  closed_at: null,
  cash_register_id: 11,
  user_id: 1,
  CashRegister: {
    id: 11,
    name: "Caisse A",
    is_active: true,
    recyclery_id: 1,
  },
};

const sessionTransaction: TransactionModel = {
  id: 2001,
  createdAt: nowIso,
  updatedAt: nowIso,
  change_amount: 0,
  total_amount: 45.5,
  payment_method: "card",
  transactionType: "sell",
  payment_amount: 45.5,
  status: "completed",
  created_by: 1,
  total_amount_before_promotion: 45.5,
  cash_session_id: 101,
  customer_name: null,
  customer_email: null,
  customer_postal_code: null,
  transactionId: null,
  global_promotion: null,
  global_promotion_type: null,
  CashSession: {
    ...activeSession,
    User: {
      id: 1,
      username: "caissier",
      email: "caissier@recyclerie.fr",
      role: "employee",
    },
    CashRegister: {
      ...activeSession.CashRegister!,
      Recyclery: {
        id: 1,
        name: "Recyclerie Centre",
        city: "Lille",
        is_active: true,
      },
    },
  },
};

/** A Sale of the same Store, from another register's session. */
const otherRegisterTransaction: TransactionModel = {
  ...sessionTransaction,
  id: 2002,
  total_amount: 12,
  payment_amount: 12,
  total_amount_before_promotion: 12,
  payment_method: "cash",
  cash_session_id: 202,
  CashSession: {
    ...sessionTransaction.CashSession!,
    id: 202,
    cash_register_id: 12,
    CashRegister: {
      ...sessionTransaction.CashSession!.CashRegister!,
      id: 12,
      name: "Caisse B",
    },
  },
};

/** Params of every `GET /api/sales-transactions` the story serves. */
const listTransactions = fn();

const listResponse = (rows: TransactionModel[]) => ({
  data: {
    success: true,
    data: rows,
    pagination: {
      total: rows.length,
      page: 1,
      perPage: 50,
      totalPages: 1,
      hasNext: false,
      hasPrevious: false,
    },
  },
});

/**
 * Serves categories and `GET /api/sales-transactions`. Like the server, `session`
 * narrows the list to that session; without it, it's the whole Store.
 * Returns the cleanup that restores axios.
 */
const mockApi = ({ empty }: { empty: boolean }) => {
  listTransactions.mockClear();
  const originalGet = axiosInstance.get.bind(axiosInstance);
  axiosInstance.get = ((url: string, config?: { params?: Record<string, unknown> }) => {
    if (url === "/api/categories") {
      return Promise.resolve({
        data: { success: true, data: mockCategories },
      } as never);
    }
    if (url === "/api/sales-transactions") {
      const params = config?.params ?? {};
      listTransactions(params);
      if (empty) return Promise.resolve(listResponse([]) as never);
      return Promise.resolve(
        listResponse(
          params.session
            ? [sessionTransaction]
            : [sessionTransaction, otherRegisterTransaction],
        ) as never,
      );
    }
    return originalGet(url, config as never);
  }) as typeof axiosInstance.get;
  return () => {
    axiosInstance.get = originalGet;
  };
};

function StoryWrapper() {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <SalesHistory activeSession={activeSession} />
    </QueryClientProvider>
  );
}

const meta = {
  title: "POS/SalesHistory",
  component: StoryWrapper,
  tags: ["autodocs"],
  // Before the story renders, so no query reaches the real API.
  beforeEach: ({ parameters }) => mockApi({ empty: parameters.emptyList === true }),
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "POS sales history with filters, refund flow, and transaction detail dialog. The \"Session en cours uniquement\" switch (on by default) limits it to the open cash session; off, it lists the whole Store. Mocks categories and transactions APIs.",
      },
    },
  },
} satisfies Meta<typeof StoryWrapper>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The filter form waits 1 s after a change before it applies it. */
const DEBOUNCE_TIMEOUT = { timeout: 4000 };

const lastListParams = (): Record<string, unknown> =>
  listTransactions.mock.lastCall?.[0] ?? {};

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const defaults = getSaleHistoryFilterFormDefaults();

    // Opens on the current session, with the dates hidden and not sent.
    await canvas.findByText("Transactions de la session en cours");
    await canvas.findByText("2001");
    expect(canvas.queryByText("2002")).toBeNull();
    expect(canvas.queryAllByText("Date de début")).toHaveLength(0);
    expect(canvas.queryAllByText("Date de fin")).toHaveLength(0);
    expect(lastListParams()).toMatchObject({ store_id: 1, session: 101 });
    expect(lastListParams()).not.toHaveProperty("date_from");
    expect(lastListParams()).not.toHaveProperty("date_to");

    // Switch off: the whole Store over the previous date range.
    await userEvent.click(canvas.getByLabelText("Session en cours uniquement"));
    await canvas.findByText("Transactions du magasin", undefined, DEBOUNCE_TIMEOUT);
    expect(canvas.queryAllByText("Date de début").length).toBeGreaterThan(0);
    expect(canvas.queryAllByText("Date de fin").length).toBeGreaterThan(0);
    await waitFor(() =>
      expect(lastListParams()).toMatchObject({
        store_id: 1,
        date_from: defaults.date_from,
        date_to: defaults.date_to,
      }),
    );
    expect(lastListParams()).not.toHaveProperty("session");

    // Every row the server returns is listed, another register's included.
    await canvas.findByText("2002");
    expect(canvas.getByText("2001")).toBeInTheDocument();

    // Reset turns the switch back on.
    await userEvent.click(canvas.getByRole("button", { name: "Réinitialiser les filtres" }));
    await canvas.findByText("Transactions de la session en cours");
    expect(canvas.getByLabelText("Session en cours uniquement")).toBeChecked();
    expect(canvas.queryAllByText("Date de début")).toHaveLength(0);
    await waitFor(() => expect(lastListParams()).toMatchObject({ session: 101 }));
  },
};

export const ExportFollowsTheSwitch: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await canvas.findByText("2001");

    const exportWith = async (option: string) => {
      listTransactions.mockClear();
      await userEvent.click(canvas.getByRole("button", { name: "Exporter CSV" }));
      await userEvent.click(await body.findByText(option));
      await waitFor(() => expect(listTransactions).toHaveBeenCalled());
      return lastListParams();
    };

    // "Filtered" with the switch on: the open session, no dates.
    const filtered = await exportWith("Exporter (filtres actuels)");
    expect(filtered).toMatchObject({ store_id: 1, session: 101 });
    expect(filtered).not.toHaveProperty("date_from");

    // "All": the whole Store, all dates.
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Exporter CSV" })).toBeEnabled(),
    );
    const all = await exportWith("Exporter tout");
    expect(all).toMatchObject({ store_id: 1 });
    expect(all).not.toHaveProperty("session");
    expect(all).not.toHaveProperty("date_from");
    expect(all).not.toHaveProperty("date_to");
  },
};

export const Empty: Story = {
  parameters: { emptyList: true },
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByText(
      "Aucune transaction pour la session en cours.",
    );
  },
};
