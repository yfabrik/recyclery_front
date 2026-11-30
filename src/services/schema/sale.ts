import z from "zod";
import {
  PAYMENT_METHOD_FILTER_VALUES,
  TRANSACTION_TYPE_FILTER_VALUES,
} from "../../interfaces/transactionConstants";
import {
  filterBoolean,
  filterIsoDate,
  idSchema,
} from "../../interfaces/ZodTypes";
import { toIsoDate } from "../dateService";

/** Admin sales filters (store, period, dates, transaction-number search). */
export const saleFilterFormSchema =z.object({
  store_id: z.union([idSchema(), z.literal("")]),
  period: z.enum(["week", "month", "custom"]), //TODO find enum
  date_from: filterIsoDate(),
  date_to: filterIsoDate(),
  transaction_number: z.string().trim().optional(),
});
export type SaleFilterFormValues = z.infer<typeof saleFilterFormSchema>;

/**
 * What `toSaleQuery` reads: the Suivi des Ventes page passes its own URL
 * filters (`SalesAnalyticsFilters`) as they are.
 */
export type SaleListFilterValues = Pick<
  SaleFilterFormValues,
  "store_id" | "date_from" | "date_to" | "transaction_number"
>;

/**
 * URL / form state of the POS history filters. Not the API query: see `toSaleHistoryQuery`.
 * `current_session` on: the open cash session only; the dates are hidden and not
 * sent, but keep their values for when it's turned off.
 */
export const saleHistoryFilterFormSchema =z.object({
  current_session: filterBoolean(),
  date_from: filterIsoDate(),
  date_to: filterIsoDate(),
  transaction_number: z.string().trim().optional(),
  transactionType: z.enum(TRANSACTION_TYPE_FILTER_VALUES).optional(),
  transactionMethod: z.enum(PAYMENT_METHOD_FILTER_VALUES).optional(),
});
export type SaleHistoryFilterFormValues = z.infer<typeof saleHistoryFilterFormSchema>;
export type SaleHistoryFilterFormInput = z.input<typeof saleHistoryFilterFormSchema>;

/**
 * Filters of a session's transactions, opened from the session history. They live in
 * the dialog's own state, not the URL: see `toSessionTransactionsQuery`.
 */
export type SessionTransactionsFilterValues = Pick<
  SaleHistoryFilterFormValues,
  "transactionMethod" | "transactionType"
>;

export const getSessionTransactionsFilterDefaults = (): SessionTransactionsFilterValues => ({
  transactionMethod: "",
  transactionType: "",
});

export const getSaleHistoryFilterFormDefaults = (): SaleHistoryFilterFormValues => {
  const today = new Date();
  return {
    current_session: true,
    date_from: toIsoDate(new Date(today.getFullYear(), today.getMonth(), 1)),
    date_to: toIsoDate(today),
    transaction_number: "",
    transactionType: "",
    transactionMethod: "",
  };
};
