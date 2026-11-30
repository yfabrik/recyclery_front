import type { SalesHistoryStatsDto } from "@recyclerie/api/responses/salesTransactions";
import type { ChipProps } from "@mui/material";
import type { ReactElement } from "react";
import { getPaymentMethod } from "../../constants/paymentMethods";
import { getTransactionType } from "../../constants/transactionTypes";
import { formatCurrency, roundCurrency } from "../../services/cartService";

/** One line of a breakdown card: what it counts, how many transactions, how much. */
export type BreakdownRow<K extends string = string> = {
  key: K;
  label: string;
  icon?: ReactElement | undefined;
  color?: NonNullable<ChipProps["color"]> | undefined;
  count: number;
  /** Euros, Refunds negative. */
  amount: number;
};

/** "340,00 €", and an outflow as "−340,00 €" (a minus sign, not a hyphen). */
export const formatSignedCurrency = (amount: number) =>
  amount < 0 ? `−${formatCurrency(-amount)}` : formatCurrency(amount);

/** Number of transactions and their net amount, to the cent. */
export const breakdownTotal = (
  rows: readonly Pick<BreakdownRow, "count" | "amount">[],
) => ({
  count: rows.reduce((sum, row) => sum + row.count, 0),
  amount: roundCurrency(rows.reduce((sum, row) => sum + row.amount, 0)),
});

/** How a row shows its key: its label, and its icon in its colour. */
type KeyLabelAndIcon = Pick<BreakdownRow, "label" | "icon" | "color">;

const toRows = <K extends string>(
  rows: readonly { key: K; count: number; amount: number }[],
  labelAndIconOf: (key: K) => KeyLabelAndIcon | undefined,
): BreakdownRow<K>[] =>
  rows.map(({ key, count, amount }) => {
    const shown = labelAndIconOf(key);
    return {
      key,
      label: shown?.label ?? key,
      icon: shown?.icon,
      color: shown?.color,
      count,
      amount,
    };
  });

/** The "Moyens de paiement" rows, in the server's order (a mixed payment is "Mixte"). */
export const paymentMethodBreakdown = (rows: SalesHistoryStatsDto["by_payment_method"]) =>
  toRows(rows, getPaymentMethod);

/** The "Types de transaction" rows, in the server's order. */
export const transactionTypeBreakdown = (rows: SalesHistoryStatsDto["by_transaction_type"]) =>
  toRows(rows, getTransactionType);
