import type { SalesHistoryStatsDto } from "@recyclerie/api/responses/salesTransactions";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { expect, fn, spyOn, userEvent, waitFor, within } from "storybook/test";
import { PAYMENT_METHOD_VALUES } from "../../constants/paymentMethods";
import { TRANSACTION_TYPE_VALUES } from "../../constants/transactionTypes";
import type { CashSession, TransactionModel } from "../../interfaces/Models";
import { roundCurrency } from "../../services/cartService";
import { readBreakdownCard } from "../../stories/breakdownCard";
import { installFakeServer, ok, restoreAxios } from "../../stories/fakeAxios";
import { mockCategories } from "../../stories/fixtures";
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
/** Params of every `GET /api/sales-transactions/stats/history` the story serves. */
const historyStats = fn();

const listResponse = (rows: TransactionModel[]) =>
  Promise.resolve({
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

type ListParams = {
  session?: number;
  payment_method?: string;
  type?: string;
};

/** Like the server: `session` narrows to that session, without it it's the whole Store. */
const matches = (params: ListParams) => (tx: TransactionModel) =>
  (params.session == null || tx.cash_session_id === params.session) &&
  (!params.payment_method || tx.payment_method === params.payment_method) &&
  (!params.type || tx.transactionType === params.type);

/** One row per key that occurs, largest count first, ties in enum order; Refunds negative. */
const breakdown = <K extends string>(
  rows: TransactionModel[],
  keyOf: (tx: TransactionModel) => K,
  order: readonly K[],
) =>
  order
    .map((key) => {
      const matching = rows.filter((tx) => keyOf(tx) === key);
      const amount = matching.reduce(
        (sum, tx) => sum + (tx.transactionType === "refund" ? -tx.total_amount : tx.total_amount),
        0,
      );
      return { key, count: matching.length, amount: roundCurrency(amount) };
    })
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);

const statsOf = (rows: TransactionModel[]): SalesHistoryStatsDto => ({
  by_transaction_type: breakdown(rows, (tx) => tx.transactionType, TRANSACTION_TYPE_VALUES),
  by_payment_method: breakdown(rows, (tx) => tx.payment_method, PAYMENT_METHOD_VALUES),
});

const idIn = (url: string, pattern: RegExp) => {
  const match = pattern.exec(url);
  return match ? Number(match[1]) : null;
};

/**
 * A fake server holding the Store's transactions: categories, the list, its
 * breakdown, a transaction's details and refunds, refund and cancel. Refunding
 * or cancelling changes what the list and the breakdown return next.
 */
const mockApi = ({ empty }: { empty: boolean }) => {
  listTransactions.mockClear();
  historyStats.mockClear();
  let rows = empty ? [] : [sessionTransaction, otherRegisterTransaction];
  let nextId = 3001;
  const find = (id: number | null) => rows.find((tx) => tx.id === id);

  installFakeServer({
    get: (url, config) => {
      const params: ListParams = config?.params ?? {};
      if (url === "/api/categories") return ok(mockCategories);
      if (url === "/api/sales-transactions") {
        listTransactions(params);
        return listResponse(rows.filter(matches(params)));
      }
      if (url === "/api/sales-transactions/stats/history") {
        historyStats(params);
        return ok(statsOf(rows.filter(matches(params))));
      }
      const refundsOf = find(idIn(url, /^\/api\/sales-transactions\/(\d+)\/refunds$/));
      if (refundsOf) return ok({ refunds: [], parent: refundsOf });
      const detail = find(idIn(url, /^\/api\/sales-transactions\/(\d+)$/));
      if (detail) return ok({ ...detail, items: [], refunds: [] });
      return Promise.reject(new Error(`Unhandled GET ${url}`));
    },
    post: (url, _config, body) => {
      const sale = find(idIn(url, /^\/api\/sales-transactions\/(\d+)\/refunds$/));
      if (!sale) return Promise.reject(new Error(`Unhandled POST ${url}`));
      const data = body as { cash_session_id: number; payment_method: TransactionModel["payment_method"] };
      // Refunds the whole Sale, whatever lines the form sent.
      const refund: TransactionModel = {
        ...sale,
        id: nextId++,
        transactionType: "refund",
        transactionId: sale.id,
        payment_method: data.payment_method,
        cash_session_id: data.cash_session_id,
      };
      rows = [...rows, refund];
      return ok({ refund });
    },
    delete: (url) => {
      const id = idIn(url, /^\/api\/sales-transactions\/(\d+)$/);
      if (!find(id)) return Promise.reject(new Error(`Unhandled DELETE ${url}`));
      rows = rows.filter((tx) => tx.id !== id);
      return Promise.resolve({ data: { success: true, message: "Transaction annulée" } });
    },
  });
  return restoreAxios;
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
          "POS sales history with filters, refund flow, and transaction detail dialog. The \"Session en cours uniquement\" switch (on by default) limits it to the open cash session; off, it lists the whole Store. The \"Moyens de paiement\" and \"Types de transaction\" cards break the listed transactions down. A fake server holds the transactions, so a refund or a cancel changes what the list and the cards show.",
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

const lastStatsParams = (): Record<string, unknown> =>
  historyStats.mock.lastCall?.[0] ?? {};

/** The list's last query, less what only the list reads (`include`, `page`). */
const lastListQuery = () => {
  const { include: _include, page: _page, ...query } = lastListParams();
  return query;
};

const breakdownCards = (canvasElement: HTMLElement) => ({
  payments: () => readBreakdownCard(canvasElement, "Moyens de paiement"),
  types: () => readBreakdownCard(canvasElement, "Types de transaction"),
});

/** The number of transactions the table lists. */
const listedRows = (canvasElement: HTMLElement) =>
  canvasElement.querySelectorAll("tbody tr").length;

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
    const { payments, types } = breakdownCards(canvasElement);
    await within(canvasElement).findByText(
      "Aucune transaction pour la session en cours.",
    );
    await waitFor(() =>
      expect(within(payments().card).getByText("Aucune transaction")).toBeInTheDocument(),
    );
    expect(within(types().card).getByText("Aucune transaction")).toBeInTheDocument();
  },
};

export const CardsFollowTheList: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const { payments, types } = breakdownCards(canvasElement);

    // Switch on: the cards count the open session's transactions, as the table lists them.
    await canvas.findByText("2001");
    await waitFor(() => expect(payments().total).toBe("1 transaction · 45,50 €"));
    expect(listedRows(canvasElement)).toBe(1);
    expect(payments().rows).toEqual(["Carte bancaire · 1 · 45,50 €"]);
    expect(types().total).toBe("1 transaction · 45,50 €");
    expect(types().rows).toEqual(["Vente · 1 · 45,50 €"]);
    expect(lastStatsParams()).toEqual(lastListQuery());
    expect(lastStatsParams()).toMatchObject({ store_id: 1, session: 101 });

    // Switch off: the whole Store, in both.
    await userEvent.click(canvas.getByLabelText("Session en cours uniquement"));
    await canvas.findByText("2002", undefined, DEBOUNCE_TIMEOUT);
    await waitFor(() => expect(payments().total).toBe("2 transactions · 57,50 €"));
    expect(listedRows(canvasElement)).toBe(2);
    // Ties in the server's order.
    expect(payments().rows).toEqual(["Espèces · 1 · 12,00 €", "Carte bancaire · 1 · 45,50 €"]);
    expect(types().rows).toEqual(["Vente · 2 · 57,50 €"]);
    expect(lastStatsParams()).toEqual(lastListQuery());
    expect(lastStatsParams()).not.toHaveProperty("session");

    // A payment-method filter narrows both.
    await userEvent.click(canvas.getByRole("combobox", { name: /payment type/ }));
    await userEvent.click(await body.findByRole("option", { name: "Espèces" }));
    await waitFor(() => {
      expect(canvas.getByText("2002")).toBeInTheDocument();
      expect(canvas.queryByText("2001")).toBeNull();
    }, DEBOUNCE_TIMEOUT);
    await waitFor(() => expect(payments().rows).toEqual(["Espèces · 1 · 12,00 €"]));
    expect(listedRows(canvasElement)).toBe(1);
    expect(types().total).toBe("1 transaction · 12,00 €");
    expect(lastStatsParams()).toEqual(lastListQuery());
    expect(lastStatsParams()).toMatchObject({ payment_method: "cash" });
  },
};

export const RefundUpdatesTheCards: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const { payments, types } = breakdownCards(canvasElement);

    // Another register's Sale is refundable: the switch off lists it.
    await canvas.findByText("2001");
    await userEvent.click(canvas.getByLabelText("Session en cours uniquement"));
    const sale = (await canvas.findByText("2002", undefined, DEBOUNCE_TIMEOUT)).closest("tr")!;
    await waitFor(() => expect(types().total).toBe("2 transactions · 57,50 €"));

    await userEvent.click(within(sale).getByRole("button", { name: "Remboursement" }));
    const dialog = await body.findByRole("dialog");
    await userEvent.click(await within(dialog).findByRole("combobox", { name: /Raison du remboursement/ }));
    await userEvent.click(await body.findByRole("option", { name: "Demande client" }));
    await userEvent.click(within(dialog).getByRole("combobox", { name: /Mode de remboursement/ }));
    await userEvent.click(await body.findByRole("option", { name: "Espèces" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Procéder au remboursement" }));

    // The list and the cards show the Refund, without a reload.
    await canvas.findByText("3001");
    await waitFor(() =>
      expect(types().rows).toEqual(["Vente · 2 · 57,50 €", "Remboursement · 1 · −12,00 €"]),
    );
    expect(types().total).toBe("3 transactions · 45,50 €");
    expect(payments().rows).toEqual(["Espèces · 2 · 0,00 €", "Carte bancaire · 1 · 45,50 €"]);
    expect(listedRows(canvasElement)).toBe(3);
  },
};

export const CancelUpdatesTheCards: Story = {
  beforeEach: () => {
    const confirm = spyOn(window, "confirm").mockReturnValue(true);
    return () => confirm.mockRestore();
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { payments, types } = breakdownCards(canvasElement);

    const sale = (await canvas.findByText("2001")).closest("tr")!;
    await waitFor(() => expect(payments().total).toBe("1 transaction · 45,50 €"));

    await userEvent.click(within(sale).getByRole("button", { name: "annuler la transaction" }));

    // The list and the cards drop it, without a reload.
    await canvas.findByText("Aucune transaction pour la session en cours.");
    await waitFor(() =>
      expect(within(payments().card).getByText("Aucune transaction")).toBeInTheDocument(),
    );
    expect(within(types().card).getByText("Aucune transaction")).toBeInTheDocument();
  },
};
