import type {
  transactionsFilters,
  transactionsHistoryStatsFilters,
} from "../../services/api/transactions";

/**
 * First element of every sales history query key: the pages of the history lists
 * and their breakdown. Invalidate it after a refund, an edit or a cancel.
 */
export const TRANSACTIONS_HISTORY_QUERY_KEY = ["transactionsHistory"] as const;

/** `["transactionsHistory", { store_id?, page, query }]`: one page of a history list. */
export const transactionsHistoryQueryKey = (list: {
  store_id?: number | undefined;
  page: number;
  query: transactionsFilters;
}) => [...TRANSACTIONS_HISTORY_QUERY_KEY, list] as const;

/**
 * `["transactionsHistory", "stats", filters]`: nested under the lists' key, so
 * invalidating the lists refreshes their breakdown cards too.
 */
export const transactionsHistoryStatsQueryKey = (filters: transactionsHistoryStatsFilters) =>
  [...TRANSACTIONS_HISTORY_QUERY_KEY, "stats", filters] as const;
