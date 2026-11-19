import { useQuery } from "@tanstack/react-query";
import {
  getTransactionsHistoryStats,
  type transactionsHistoryStatsFilters,
} from "../services/api/transactions";

/** First element of the sales history list's query key. Invalidate it after a refund, an edit or a cancel. */
export const TRANSACTIONS_HISTORY_QUERY_KEY = ["transactionsHistory"] as const;

/**
 * `["transactionsHistory", "stats", filters]`: nested under the list's key, so
 * invalidating the list refreshes its breakdown cards too.
 */
export const transactionsHistoryStatsQueryKey = (filters: transactionsHistoryStatsFilters) =>
  [...TRANSACTIONS_HISTORY_QUERY_KEY, "stats", filters] as const;

/**
 * The breakdown of the transactions `getTransactions` lists for the same filters.
 * Pass the list's filters without `include` and `page`, so the cards describe the table's rows.
 */
export const useTransactionsHistoryStats = (
  filters: transactionsHistoryStatsFilters,
  { enabled = true }: { enabled?: boolean } = {},
) =>
  useQuery({
    queryKey: transactionsHistoryStatsQueryKey(filters),
    queryFn: () =>
      getTransactionsHistoryStats(filters).then((response) => response.data.data),
    enabled,
  });
