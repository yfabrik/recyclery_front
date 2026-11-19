import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { CashSession, TransactionModel } from "../../interfaces/Models";
import { readBreakdownCard } from "../../stories/breakdownCard";
import { installFakeServer, ok, restoreAxios } from "../../stories/fakeAxios";
import { mockCategories } from "../../stories/fixtures";
import {
  historyStatsOf,
  matchesListQuery,
  transactionListResponse,
  type TransactionListParams,
} from "../../stories/fixtures/salesTransactionsServer";
import { NoOpenedRegister } from "./NoOpenedRegister";

const nowIso = new Date().toISOString();
const hoursAgo = (hours: number) => new Date(Date.now() - 1000 * 60 * 60 * hours).toISOString();

const storesResponse = {
  success: true,
  data: [
    {
      id: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
      manager_id: null,
      name: "Recyclerie Centre",
      address: "12 rue des Ateliers",
      phone: null,
      email: null,
      city: "Lille",
      postal_code: "59000",
      is_active: true,
      caisses: [
        {
          id: 11,
          name: "Caisse A",
          is_active: true,
          recyclery_id: 1,
        },
      ],
    },
  ],
};

const caissesListResponse = {
  success: true,
  data: [
    {
      id: 11,
      name: "Caisse A",
      is_active: true,
      recyclery_id: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
      store_name: "Recyclerie Centre",
      total_sessions: 2,
      last_session: nowIso,
    },
  ],
};

/** Yesterday's session: two Sales and a Refund. */
const earlierSession: CashSession = {
  id: 1101,
  createdAt: hoursAgo(24),
  updatedAt: nowIso,
  opening_amount: 100,
  closing_amount: 350,
  expected_amount: 348,
  difference_amount: -2,
  status: "close",
  notes: null,
  closed_at: hoursAgo(15),
  cash_register_id: 11,
  user_id: 1,
};

/** Today's session: more Sales than a page holds. */
const busySession: CashSession = {
  ...earlierSession,
  id: 1102,
  createdAt: hoursAgo(8),
  opening_amount: 120,
  closing_amount: 410,
  expected_amount: 410,
  difference_amount: 0,
  closed_at: hoursAgo(1),
};

const registerDetailsResponse = {
  success: true,
  data: {
    id: 11,
    name: "Caisse A",
    is_active: true,
    recyclery_id: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
    store_name: "Recyclerie Centre",
    total_sessions: 2,
    last_session: nowIso,
    sessions: [earlierSession, busySession],
  },
};

const sessionDetailsResponse = {
  success: true,
  data: {
    ...earlierSession,
    SalesTransactions: [],
  },
};

/** A transaction of `session`, with the session's cashier and Store, as the list includes them. */
const transactionOf = (
  session: CashSession,
  id: number,
  overrides: Partial<TransactionModel> = {},
): TransactionModel => {
  const amount = overrides.total_amount ?? 10;
  return {
    id,
    createdAt: session.createdAt,
    updatedAt: session.createdAt,
    change_amount: 0,
    total_amount: amount,
    total_amount_before_promotion: amount,
    payment_amount: amount,
    payment_method: "cash",
    transactionType: "sell",
    status: "completed",
    created_by: 1,
    cash_session_id: session.id,
    customer_name: null,
    customer_email: null,
    customer_postal_code: null,
    transactionId: null,
    global_promotion: null,
    global_promotion_type: null,
    CashSession: {
      ...session,
      User: { id: 1, username: "caissier", email: "caissier@recyclerie.fr", role: "employee" },
      CashRegister: {
        id: 11,
        name: "Caisse A",
        is_active: true,
        recyclery_id: 1,
        Recyclery: { id: 1, name: "Recyclerie Centre", city: "Lille", is_active: true },
      },
    },
    ...overrides,
  };
};

const transactions: TransactionModel[] = [
  transactionOf(earlierSession, 2001, { payment_method: "card", total_amount: 45.5 }),
  transactionOf(earlierSession, 2002, { payment_method: "cash", total_amount: 12 }),
  transactionOf(earlierSession, 2003, {
    payment_method: "cash",
    total_amount: 4,
    transactionType: "refund",
    transactionId: 2002,
  }),
  // 55 Sales, cash and card in turn: two pages.
  ...Array.from({ length: 55 }, (_, i) =>
    transactionOf(busySession, 3001 + i, { payment_method: i % 2 ? "card" : "cash" }),
  ),
];

/** Params of every `GET /api/sales-transactions` the story serves. */
const listTransactions = fn();
/** Params of every `GET /api/sales-transactions/stats/history` the story serves. */
const historyStats = fn();
/** Id of every `GET /api/sales-transactions/:id` the story serves. */
const transactionDetails = fn();

const TRANSACTION_URL = /^\/api\/sales-transactions\/(\d+)$/;

/** A fake server: stores, registers, the register's sessions, and a session's transactions. */
const mockApi = () => {
  listTransactions.mockClear();
  historyStats.mockClear();
  transactionDetails.mockClear();

  installFakeServer({
    get: (url, config) => {
      const params: TransactionListParams = config?.params ?? {};
      if (url === "/api/recycleries") return Promise.resolve({ data: storesResponse });
      if (url === "/api/stores/1/cash-registers") return Promise.resolve({ data: caissesListResponse });
      if (url === "/api/cash-registers/11") return Promise.resolve({ data: registerDetailsResponse });
      if (url === "/api/cash-sessions/1101" || url === "/api/cash-sessions/1102") {
        return Promise.resolve({ data: sessionDetailsResponse });
      }
      if (url === "/api/categories") return ok(mockCategories);
      if (url === "/api/sales-transactions") {
        listTransactions(params);
        return transactionListResponse(transactions.filter(matchesListQuery(params)), params.page);
      }
      if (url === "/api/sales-transactions/stats/history") {
        historyStats(params);
        return ok(historyStatsOf(transactions.filter(matchesListQuery(params))));
      }
      const id = Number(TRANSACTION_URL.exec(url)?.[1]);
      const detail = transactions.find((tx) => tx.id === id);
      if (detail) {
        transactionDetails(id);
        return ok({ ...detail, items: [], refunds: [] });
      }
      return Promise.reject(new Error(`Unhandled GET ${url}`));
    },
    post: (url) => {
      if (url === "/api/cash-sessions/open") {
        return Promise.resolve({
          data: { success: true, message: "Session ouverte", data: sessionDetailsResponse.data },
        });
      }
      return Promise.reject(new Error(`Unhandled POST ${url}`));
    },
  });
  return restoreAxios;
};

function StoryWrapper() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <NoOpenedRegister />
    </QueryClientProvider>
  );
}

const meta = {
  title: "Components/POS/NoOpenedRegister",
  component: StoryWrapper,
  tags: ["autodocs"],
  // Before the story renders, so no query reaches the real API.
  beforeEach: () => mockApi(),
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "POS screen when no cash register session is open. Mocks store list, register history, a session's transactions, and session open API. \"Voir les transactions\" on a session of the history lists that session's transactions, read-only, with the breakdown cards.",
      },
    },
  },
} satisfies Meta<typeof StoryWrapper>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Opens "Historique des sessions" for Caisse A. */
const openHistory = async (canvasElement: HTMLElement) => {
  await userEvent.click(
    await within(canvasElement).findByRole("button", { name: "Voir historique" }),
  );
  return within(canvasElement.ownerDocument.body).findByRole("dialog", {
    name: "Historique des sessions - Caisse A",
  });
};

/** Clicks "Voir les transactions" on that session's row of the history. */
const openSessionTransactions = async (
  canvasElement: HTMLElement,
  history: HTMLElement,
  sessionId: number,
) => {
  const row = (await within(history).findByText(new RegExp(`^Session #${sessionId} `))).closest("li")!;
  await userEvent.click(within(row).getByRole("button", { name: "Voir les transactions" }));
  return within(canvasElement.ownerDocument.body).findByRole("dialog", {
    name: new RegExp(`^Session #${sessionId} · `),
  });
};

const lastListParams = (): Record<string, unknown> => listTransactions.mock.lastCall?.[0] ?? {};
const lastStatsParams = (): Record<string, unknown> => historyStats.mock.lastCall?.[0] ?? {};

/** The list's last query, less what only the list reads (`include`, `page`). */
const lastListQuery = () => {
  const { include: _include, page: _page, ...query } = lastListParams();
  return query;
};

/** The transaction numbers the table lists, in order. */
const listedIds = (dialog: HTMLElement) =>
  Array.from(dialog.querySelectorAll("tbody tr"), (row) => row.querySelector("td")?.textContent);

const breakdownCards = (dialog: HTMLElement) => ({
  payments: () => readBreakdownCard(dialog, "Moyens de paiement"),
  types: () => readBreakdownCard(dialog, "Types de transaction"),
});

/** Picks an option of one of the dialog's filters. */
const pickFilter = async (dialog: HTMLElement, label: string, option: string) => {
  await userEvent.click(within(dialog).getByRole("combobox", { name: label }));
  await userEvent.click(
    await within(dialog.ownerDocument.body).findByRole("option", { name: option }),
  );
};

const shown = (iso: string) => new Date(iso).toLocaleString("fr-FR");

export const Default: Story = {};

export const HistoryDialogOpened: Story = {
  play: async ({ canvasElement }) => {
    const history = await openHistory(canvasElement);
    // Each session can reprint its summary and list its transactions.
    for (const id of [1101, 1102]) {
      const row = (await within(history).findByText(new RegExp(`^Session #${id} `))).closest("li")!;
      expect(within(row).getByRole("button", { name: "Réimprimer bilan" })).toBeEnabled();
      expect(within(row).getByRole("button", { name: "Voir les transactions" })).toBeEnabled();
    }
  },
};

export const SessionTransactions: Story = {
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const history = await openHistory(canvasElement);
    const dialog = await openSessionTransactions(canvasElement, history, 1101);
    const { payments, types } = breakdownCards(dialog);

    expect(within(dialog).getByRole("heading", { level: 2 })).toHaveTextContent(
      `Session #1101 · Caisse A · ${shown(earlierSession.createdAt)} → ${shown(earlierSession.closed_at!)}`,
    );

    // That session only, whatever the Store or the dates.
    await within(dialog).findByText("2001");
    expect(listedIds(dialog)).toEqual(["2001", "2002", "2003"]);
    expect(lastListParams()).toMatchObject({ session: 1101, page: 1 });
    for (const key of ["store_id", "date_from", "date_to", "payment_method", "type"]) {
      expect(lastListParams()).not.toHaveProperty(key);
    }

    // The cards break down the same transactions.
    await waitFor(() => expect(types().total).toBe("3 transactions · 53,50 €"));
    expect(types().rows).toEqual(["Vente · 2 · 57,50 €", "Remboursement · 1 · −4,00 €"]);
    expect(payments().rows).toEqual(["Espèces · 2 · 8,00 €", "Carte bancaire · 1 · 45,50 €"]);
    expect(lastStatsParams()).toEqual(lastListQuery());

    // Read-only: details and reprint, no edit, refund or cancel.
    for (const row of dialog.querySelectorAll<HTMLElement>("tbody tr")) {
      const buttons = within(row).getAllByRole("button").map((button) => button.getAttribute("aria-label"));
      expect(buttons).toEqual(["Voir les détails", "Réimprimer le ticket"]);
    }
    expect(within(dialog).queryByRole("button", { name: "Remboursement" })).toBeNull();
    expect(within(dialog).queryByRole("button", { name: "annuler la transaction" })).toBeNull();
    expect(within(dialog).queryByRole("button", { name: "Modifier" })).toBeNull();
    expect(within(dialog).queryByRole("button", { name: /Exporter/ })).toBeNull();

    // The details dialog can't be edited.
    const sale = within(dialog).getByText("2001").closest("tr")!;
    await userEvent.click(within(sale).getByRole("button", { name: "Voir les détails" }));
    const details = await body.findByRole("dialog", { name: "Détails de la Transaction #2001" });
    expect(within(details).queryByRole("button", { name: "Enregistrer" })).toBeNull();
    await userEvent.click(within(details).getByRole("button", { name: "Fermer" }));
    await waitFor(() => expect(details).not.toBeInTheDocument());

    // Reprint loads the transaction and prints its receipt.
    await userEvent.click(within(sale).getByRole("button", { name: "Réimprimer le ticket" }));
    await waitFor(() => expect(transactionDetails).toHaveBeenLastCalledWith(2001));
    await waitFor(() =>
      expect(canvasElement.ownerDocument.body).toHaveTextContent("Ticket N°: 2001"),
    );

    // "Fermer" goes back to the session history.
    await userEvent.click(within(dialog).getByRole("button", { name: "Fermer" }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(
      await body.findByRole("dialog", { name: "Historique des sessions - Caisse A" }),
    ).toBeInTheDocument();
  },
};

export const SessionTransactionsFilters: Story = {
  play: async ({ canvasElement }) => {
    const history = await openHistory(canvasElement);
    let dialog = await openSessionTransactions(canvasElement, history, 1101);
    const cards = () => breakdownCards(dialog);
    await within(dialog).findByText("2001");

    // Payment method: the list and the cards together.
    await pickFilter(dialog, "Mode de paiement", "Espèces");
    await waitFor(() => expect(listedIds(dialog)).toEqual(["2002", "2003"]));
    expect(lastListParams()).toMatchObject({ session: 1101, payment_method: "cash" });
    await waitFor(() => expect(cards().payments().rows).toEqual(["Espèces · 2 · 8,00 €"]));
    expect(cards().types().rows).toEqual(["Vente · 1 · 12,00 €", "Remboursement · 1 · −4,00 €"]);
    expect(lastStatsParams()).toEqual(lastListQuery());

    // Then the type.
    await pickFilter(dialog, "Type de transaction", "Remboursement");
    await waitFor(() => expect(listedIds(dialog)).toEqual(["2003"]));
    expect(lastListParams()).toMatchObject({ session: 1101, payment_method: "cash", type: "refund" });
    await waitFor(() => expect(cards().types().rows).toEqual(["Remboursement · 1 · −4,00 €"]));
    expect(cards().payments().rows).toEqual(["Espèces · 1 · −4,00 €"]);
    expect(lastStatsParams()).toEqual(lastListQuery());

    // Closed and opened again: no filter.
    await userEvent.click(within(dialog).getByRole("button", { name: "Fermer" }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    dialog = await openSessionTransactions(canvasElement, history, 1101);
    await waitFor(() => expect(listedIds(dialog)).toEqual(["2001", "2002", "2003"]));
    expect(within(dialog).getByRole("combobox", { name: "Mode de paiement" })).toHaveTextContent(
      "Tous les types de paiement",
    );
    expect(within(dialog).getByRole("combobox", { name: "Type de transaction" })).toHaveTextContent(
      "Tous les types de transactions",
    );
    expect(lastListParams()).not.toHaveProperty("payment_method");
    expect(lastListParams()).not.toHaveProperty("type");
    await waitFor(() => expect(cards().types().total).toBe("3 transactions · 53,50 €"));
  },
};

export const SessionTransactionsPaging: Story = {
  play: async ({ canvasElement }) => {
    const history = await openHistory(canvasElement);
    const dialog = await openSessionTransactions(canvasElement, history, 1102);

    // 55 transactions: 50 on the first page, the cards count them all.
    await within(dialog).findByText("3001");
    expect(listedIds(dialog)).toHaveLength(50);
    await waitFor(() =>
      expect(readBreakdownCard(dialog, "Types de transaction").total).toBe("55 transactions · 550,00 €"),
    );

    await userEvent.click(within(dialog).getByRole("button", { name: "Aller à la page 2" }));
    await waitFor(() => expect(listedIds(dialog)).toEqual(["3051", "3052", "3053", "3054", "3055"]));
    expect(lastListParams()).toMatchObject({ session: 1102, page: 2 });

    // A filter starts over from the first page.
    await pickFilter(dialog, "Mode de paiement", "Carte bancaire");
    await waitFor(() => expect(lastListParams()).toMatchObject({ payment_method: "card", page: 1 }));
    await waitFor(() => expect(listedIds(dialog)).toHaveLength(27));
    expect(listedIds(dialog)[0]).toBe("3002");
  },
};
