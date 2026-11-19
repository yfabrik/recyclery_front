/**
 * What a fake server answers for the sales transactions list and its breakdown, so the
 * stories' list and cards are computed from the same rows, as the real routes are.
 */
import type { SalesHistoryStatsDto } from "@recyclerie/api/responses/salesTransactions";
import type { AxiosRequestConfig } from "axios";
import { fn } from "storybook/test";
import { PAYMENT_METHOD_VALUES } from "../../constants/paymentMethods";
import { TRANSACTION_TYPE_VALUES } from "../../constants/transactionTypes";
import type { TransactionModel } from "../../interfaces/Models";
import type {
  transactionsFilters,
  transactionsHistoryStatsFilters,
} from "../../services/api/transactions";
import { roundCurrency } from "../../services/cartService";
import { ok } from "../fakeAxios";

/** The params `getTransactions` sends to `GET /api/sales-transactions` (`include` joined with commas). */
type ListRequestParams = Omit<transactionsFilters, "include"> & { include?: string | undefined };

const LIST_URL = "/api/sales-transactions";
const STATS_URL = "/api/sales-transactions/stats/history";
const PER_PAGE = 50;

/** Like the server: `session` narrows to that session, without it it's the whole Store. */
const matchesListQuery = (params: transactionsHistoryStatsFilters) => (tx: TransactionModel) =>
  (params.session == null || tx.cash_session_id === params.session) &&
  (!params.payment_method || tx.payment_method === params.payment_method) &&
  (!params.type || tx.transactionType === params.type);

/** The list's envelope for the requested page (50 rows a page), as an axios response. */
const transactionListResponse = (rows: TransactionModel[], page = 1) => {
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
const historyStatsOf = (rows: TransactionModel[]): SalesHistoryStatsDto => ({
  by_transaction_type: breakdown(rows, (tx) => tx.transactionType, TRANSACTION_TYPE_VALUES),
  by_payment_method: breakdown(rows, (tx) => tx.payment_method, PAYMENT_METHOD_VALUES),
});

/**
 * `GET /api/sales-transactions` and its `/stats/history` for a story's fake server, both
 * answered from the same rows. Records the params of every request, so a play can check
 * what the page asked for. Create it once per stories file and `clear` it before each story.
 */
export const createTransactionListRoutes = () => {
  /** Params of every `GET /api/sales-transactions` served. */
  const listRequests = fn<(params: ListRequestParams) => void>();
  /** Params of every `GET /api/sales-transactions/stats/history` served. */
  const statsRequests = fn<(params: transactionsHistoryStatsFilters) => void>();

  /** The params of the last list request, `{}` before any. */
  const lastListParams = (): ListRequestParams => listRequests.mock.lastCall?.[0] ?? {};

  return {
    listRequests,
    /** Forgets the requests of the previous story. */
    clear: () => {
      listRequests.mockClear();
      statsRequests.mockClear();
    },
    /** The answer to `GET url` over `rows` when it's the list or its breakdown, else `undefined`. */
    get: (url: string, config: AxiosRequestConfig | undefined, rows: readonly TransactionModel[]) => {
      if (url === LIST_URL) {
        const params: ListRequestParams = config?.params ?? {};
        listRequests(params);
        return transactionListResponse(rows.filter(matchesListQuery(params)), params.page);
      }
      if (url === STATS_URL) {
        const params: transactionsHistoryStatsFilters = config?.params ?? {};
        statsRequests(params);
        return ok(historyStatsOf(rows.filter(matchesListQuery(params))));
      }
      return undefined;
    },
    lastListParams,
    /** The params of the last breakdown request, `{}` before any. */
    lastStatsParams: (): transactionsHistoryStatsFilters => statsRequests.mock.lastCall?.[0] ?? {},
    /** The list's last query, less what only the list reads (`include`, `page`). */
    lastListQuery: () => {
      const { include: _include, page: _page, ...query } = lastListParams();
      return query;
    },
  };
};
