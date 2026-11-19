/**
 * What a fake server answers for the sales transactions list and its breakdown, so the
 * stories' list and cards are computed from the same rows, as the real routes are.
 */
import type { SalesHistoryStatsDto } from "@recyclerie/api/responses/salesTransactions";
import { PAYMENT_METHOD_VALUES } from "../../constants/paymentMethods";
import { TRANSACTION_TYPE_VALUES } from "../../constants/transactionTypes";
import type { TransactionModel } from "../../interfaces/Models";
import { roundCurrency } from "../../services/cartService";

/** The params of `GET /api/sales-transactions` (and its `/stats/history`) the stories read. */
export type TransactionListParams = {
  session?: number;
  payment_method?: string;
  type?: string;
  page?: number;
};

const PER_PAGE = 50;

/** Like the server: `session` narrows to that session, without it it's the whole Store. */
export const matchesListQuery = (params: TransactionListParams) => (tx: TransactionModel) =>
  (params.session == null || tx.cash_session_id === params.session) &&
  (!params.payment_method || tx.payment_method === params.payment_method) &&
  (!params.type || tx.transactionType === params.type);

/** The list's envelope for the requested page (50 rows a page), as an axios response. */
export const transactionListResponse = (rows: TransactionModel[], page = 1) => {
  const totalPages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  return Promise.resolve({
    data: {
      success: true,
      data: rows.slice((page - 1) * PER_PAGE, page * PER_PAGE),
      pagination: {
        total: rows.length,
        page,
        perPage: PER_PAGE,
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1,
      },
    },
  });
};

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

/** `GET /api/sales-transactions/stats/history` for the rows the list matches. */
export const historyStatsOf = (rows: TransactionModel[]): SalesHistoryStatsDto => ({
  by_transaction_type: breakdown(rows, (tx) => tx.transactionType, TRANSACTION_TYPE_VALUES),
  by_payment_method: breakdown(rows, (tx) => tx.payment_method, PAYMENT_METHOD_VALUES),
});
