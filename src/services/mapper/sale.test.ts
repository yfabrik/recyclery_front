import { describe, expect, it } from "vitest";
import type { SalesAnalyticsFilters } from "../../components/admin/salesAnalytics/filters";
import {
  getSessionTransactionsFilterDefaults,
  type SaleHistoryFilterFormValues,
} from "../schema/sale";
import { toSaleHistoryQuery, toSaleQuery, toSessionTransactionsQuery } from "./sale";

// The Suivi des Ventes page's own URL filters, as its transaction list passes them.
const sale: SalesAnalyticsFilters = {
  store_id: "",
  period: "quarter",
  date_from: "2026-10-01",
  date_to: "2026-10-15",
  compare: "last_year",
  transaction_number: "42",
};

const history: SaleHistoryFilterFormValues = {
  current_session: false,
  date_from: "2026-10-01",
  date_to: "2026-10-15",
  transaction_number: "",
  transactionType: "",
  transactionMethod: "",
};

/** The open cash session's id, as `SalesHistory` passes it. */
const sessionId = 101;

describe("toSaleQuery", () => {
  it("forwards the dates and the transaction-number search, not the period or the comparison", () => {
    expect(toSaleQuery(sale)).toEqual({
      date_from: "2026-10-01",
      date_to: "2026-10-15",
      transaction_number: "42",
    });
  });

  it("omits a blank store and a blank transaction-number search", () => {
    expect(toSaleQuery({ ...sale, transaction_number: "" })).toEqual({
      date_from: "2026-10-01",
      date_to: "2026-10-15",
    });
  });

  it("forwards the store when selected", () => {
    expect(toSaleQuery({ ...sale, store_id: 2 })).toMatchObject({ store_id: 2 });
  });
});

describe("toSaleHistoryQuery", () => {
  it("with the current-session switch on, asks for the open session and sends no dates", () => {
    const query = toSaleHistoryQuery({ ...history, current_session: true }, sessionId);
    expect(query).toEqual({ session: 101 });
    expect(query).not.toHaveProperty("date_from");
    expect(query).not.toHaveProperty("date_to");
  });

  it("with the switch off, sends the dates and no session", () => {
    const query = toSaleHistoryQuery(history, sessionId);
    expect(query).toEqual({
      date_from: "2026-10-01",
      date_to: "2026-10-15",
    });
    expect(query).not.toHaveProperty("session");
  });

  it.each([true, false])(
    "sends the type, payment method and transaction number (switch on: %s)",
    (current_session) => {
      const query = toSaleHistoryQuery(
        {
          ...history,
          current_session,
          transaction_number: "42",
          transactionType: "refund",
          transactionMethod: "card",
        },
        sessionId,
      );
      expect(query).toMatchObject({
        transaction_number: "42",
        type: "refund",
        payment_method: "card",
      });
    },
  );

  it("renames the form-only keys to API params and does not leak them", () => {
    const query = toSaleHistoryQuery(
      {
        ...history,
        transaction_number: "42",
        transactionType: "refund",
        transactionMethod: "card",
      },
      sessionId,
    );
    expect(query).toEqual({
      date_from: "2026-10-01",
      date_to: "2026-10-15",
      transaction_number: "42",
      type: "refund",
      payment_method: "card",
    });
    expect(query).not.toHaveProperty("transactionType");
    expect(query).not.toHaveProperty("transactionMethod");
    expect(query).not.toHaveProperty("current_session");
  });
});

describe("toSessionTransactionsQuery", () => {
  /** A session picked in the session history. */
  const historySessionId = 1101;

  it("asks for that session only, with no dates, store or transaction number", () => {
    expect(
      toSessionTransactionsQuery(getSessionTransactionsFilterDefaults(), historySessionId),
    ).toEqual({ session: 1101 });
  });

  it("sends the payment method and the type, renamed to API params", () => {
    const query = toSessionTransactionsQuery(
      { transactionMethod: "cash", transactionType: "refund" },
      historySessionId,
    );
    expect(query).toEqual({ session: 1101, payment_method: "cash", type: "refund" });
    expect(query).not.toHaveProperty("transactionMethod");
    expect(query).not.toHaveProperty("transactionType");
  });

  it("omits a blank filter", () => {
    expect(
      toSessionTransactionsQuery(
        { transactionMethod: "", transactionType: "sell" },
        historySessionId,
      ),
    ).toEqual({ session: 1101, type: "sell" });
  });
});
