import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { CashSession, TransactionModel } from "../../interfaces/Models";
import { fetchCategories } from "../../services/api/categories";
import { getTransactions } from "../../services/api/transactions";
import { toSessionTransactionsQuery } from "../../services/mapper/sale";
import {
  getSessionTransactionsFilterDefaults,
  type SessionTransactionsFilterValues,
} from "../../services/schema/sale";
import {
  TRANSACTIONS_HISTORY_QUERY_KEY,
  useTransactionsHistoryStats,
} from "../../hooks/useTransactionsHistoryStats";
import { sessionTransactionsTitle } from "../../utils/cashSessionLabels";
import { reprintTransactionReceipt } from "../../utils/transactionReceipt";
import { FormPaymentMethodSelect, FormTransactionTypeSelect } from "../forms/FormBase";
import { useReceiptPrint } from "../ReceiptPrint";
import { HistoryBreakdownCards } from "../transactions/HistoryBreakdownCards";
import { TransactionDetailsDialog } from "../transactions/TransactionDetailsDialog";
import { TransactionListTable } from "../transactions/TransactionListTable";

interface SessionTransactionsDialogProps {
  open: boolean;
  onClose: () => void;
  session: Pick<CashSession, "id" | "createdAt" | "closed_at">;
  registerName: string;
}

/**
 * A session's transactions, from the session history. Read-only: no register is open,
 * so the rows offer details and reprint only. Filtered by payment method and type in
 * its own state, which starts over each time it opens.
 */
export const SessionTransactionsDialog = ({
  open,
  onClose,
  session,
  registerName,
}: SessionTransactionsDialogProps) => {
  // Outside the dialog, so a reprint still prints if the dialog is closed meanwhile.
  const { triggerPrintReceipt, receiptPrintNode } = useReceiptPrint();

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
        <DialogTitle>{sessionTransactionsTitle(session, registerName)}</DialogTitle>
        <DialogContent>
          {/* Unmounted once the dialog has closed, so the filters and the page reset. */}
          <SessionTransactions
            sessionId={session.id}
            onReprintReceipt={(id) => reprintTransactionReceipt(id, triggerPrintReceipt)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Fermer</Button>
        </DialogActions>
      </Dialog>
      {receiptPrintNode}
    </>
  );
};

interface SessionTransactionsProps {
  sessionId: CashSession["id"];
  onReprintReceipt: (id: TransactionModel["id"]) => void;
}

const SessionTransactions = ({ sessionId, onReprintReceipt }: SessionTransactionsProps) => {
  const filters = useForm<SessionTransactionsFilterValues>({
    defaultValues: getSessionTransactionsFilterDefaults(),
  });
  const [transactionMethod, transactionType] = useWatch({
    control: filters.control,
    name: ["transactionMethod", "transactionType"],
  });
  const query = useMemo(
    () => toSessionTransactionsQuery({ transactionMethod, transactionType }, sessionId),
    [transactionMethod, transactionType, sessionId],
  );

  const [page, setPage] = useState(1);
  // A filter change starts over from the first page.
  useEffect(
    () => filters.subscribe({ formState: { values: true }, callback: () => setPage(1) }),
    [filters],
  );

  const [selectedTransaction, setSelectedTransaction] = useState<TransactionModel | null>(null);

  const transactions = useQuery({
    queryKey: [...TRANSACTIONS_HISTORY_QUERY_KEY, { page, query }],
    queryFn: () =>
      getTransactions({ ...query, include: ["refund", "items"], page }).then(
        (response) => response.data,
      ),
  });

  // The cards break down the list's rows: same query, all pages.
  const stats = useTransactionsHistoryStats(query);

  const categories = useQuery({
    queryKey: [
      "categories",
      { include: ["category", "promo"], only_category: true, sell: true },
    ],
    queryFn: () =>
      fetchCategories({
        include: ["category", "promo"],
        only_category: true,
        sell: true,
      }).then((response) => response.data.data),
  });

  return (
    <>
      <Grid container spacing={2} sx={{ pt: 1, mb: 2 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <FormPaymentMethodSelect
            control={filters.control}
            name="transactionMethod"
            label="Mode de paiement"
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <FormTransactionTypeSelect
            control={filters.control}
            name="transactionType"
            label="Type de transaction"
          />
        </Grid>
      </Grid>

      <Box sx={{ mb: 2 }}>
        <HistoryBreakdownCards stats={stats} />
      </Box>

      {transactions.isError ? (
        <Alert severity="error">Erreur lors du chargement des transactions.</Alert>
      ) : (
        // No refund, cancel or session id: every row is read-only.
        <TransactionListTable
          transactions={transactions.data?.data ?? []}
          isLoading={transactions.isLoading}
          emptyMessage="Aucune transaction pour cette session."
          page={page}
          total={transactions.data?.pagination?.total ?? 0}
          onPageChange={setPage}
          handleReprintReceipt={onReprintReceipt}
          handleShowDetail={setSelectedTransaction}
        />
      )}

      <TransactionDetailsDialog
        open={selectedTransaction !== null}
        onClose={() => setSelectedTransaction(null)}
        transaction={selectedTransaction}
        categories={categories.data ?? []}
      />
    </>
  );
};
