import type { CashSession } from "../../interfaces/Models";
import type { transactionsFilters } from "../api/transactions";
import type {
  SaleHistoryFilterFormValues,
  SaleListFilterValues,
  SessionTransactionsFilterValues,
} from "../schema/sale";
import { omitBlank } from "../zodTransform";

/**
 * Admin sales analytics transaction list query (also used by its CSV export).
 * No `period`: `GET /sales-transactions` filters on the dates only.
 */
export const toSaleQuery = (f: SaleListFilterValues): transactionsFilters => ({
  date_from: f.date_from,
  date_to: f.date_to,
  ...omitBlank({
    store_id: f.store_id,
    transaction_number: f.transaction_number,
  }),
});

/**
 * POS history query. The store comes from the active cash session, not the form.
 * Switch on: the open session only, no dates. Switch off: the dates.
 * The other filters are sent either way.
 */
export const toSaleHistoryQuery = (
  f: SaleHistoryFilterFormValues,
  sessionId: CashSession["id"],
): transactionsFilters => ({
  ...(f.current_session
    ? { session: sessionId }
    : { date_from: f.date_from, date_to: f.date_to }),
  ...omitBlank({
    transaction_number: f.transaction_number,
    type: f.transactionType,
    payment_method: f.transactionMethod,
  }),
});

/**
 * A session's transactions, from the session history: that session only, with the
 * dialog's payment-method and type filters. No dates, store or transaction number.
 */
export const toSessionTransactionsQuery = (
  f: SessionTransactionsFilterValues,
  sessionId: CashSession["id"],
): transactionsFilters => ({
  session: sessionId,
  ...omitBlank({
    type: f.transactionType,
    payment_method: f.transactionMethod,
  }),
});
