import type { SalesHistoryStatsDto } from "@recyclerie/api/responses/salesTransactions";
import { Grid } from "@mui/material";
import type { UseQueryResult } from "@tanstack/react-query";
import { BreakdownCard } from "./BreakdownCard";
import { paymentMethodBreakdown, transactionTypeBreakdown } from "./historyBreakdown";

interface HistoryBreakdownCardsProps {
  /** The breakdown of the listed transactions, from `useTransactionsHistoryStats`. */
  stats: Pick<UseQueryResult<SalesHistoryStatsDto>, "data" | "isLoading" | "isError">;
}

const LOAD_ERROR = "Erreur lors du chargement de la répartition.";

/** "Moyens de paiement" and "Types de transaction" for the transactions a list shows. */
export const HistoryBreakdownCards = ({ stats }: HistoryBreakdownCardsProps) => {
  const state = {
    loading: stats.isLoading,
    error: stats.isError ? LOAD_ERROR : undefined,
  };
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 6 }}>
        <BreakdownCard
          title="Moyens de paiement"
          rows={paymentMethodBreakdown(stats.data?.by_payment_method ?? [])}
          {...state}
        />
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <BreakdownCard
          title="Types de transaction"
          rows={transactionTypeBreakdown(stats.data?.by_transaction_type ?? [])}
          {...state}
        />
      </Grid>
    </Grid>
  );
};
