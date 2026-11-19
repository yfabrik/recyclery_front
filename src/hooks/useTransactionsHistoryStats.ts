import { useQuery } from "@tanstack/react-query";
import { transactionsHistoryStatsQueryKey } from "../components/pos/transactionsHistoryQueryKeys";
import {
  getTransactionsHistoryStats,
  type transactionsHistoryStatsFilters,
} from "../services/api/transactions";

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
