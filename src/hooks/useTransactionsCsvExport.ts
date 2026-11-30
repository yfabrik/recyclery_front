import { useState } from "react";
import { toast } from "react-toastify";
import type { transactionsFilters } from "../services/api/transactions";
import { getApiErrorMessage } from "../utils/apiToastMessage";
import {
  downloadTransactionsCsv,
  fetchAllTransactions,
} from "../utils/transactionsCsv";

type TransactionsCsvExport = {
  /** `GET /sales-transactions` filters; every page is fetched. */
  query: transactionsFilters;
  fileName: string;
};

/** Downloads every transaction matching a query as CSV, with progress and toasts. */
export const useTransactionsCsvExport = () => {
  const [isExporting, setIsExporting] = useState(false);

  const exportCsv = async ({ query, fileName }: TransactionsCsvExport) => {
    setIsExporting(true);
    try {
      const transactions = await fetchAllTransactions(query);
      downloadTransactionsCsv(fileName, transactions);
      toast.success(`Export CSV prêt (${transactions.length} lignes).`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Erreur lors de l'export CSV"));
    } finally {
      setIsExporting(false);
    }
  };

  return { exportCsv, isExporting };
};
