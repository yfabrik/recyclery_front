import { Close, Euro } from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  Grid,
  IconButton,
  MenuItem,
  Typography,
} from "@mui/material";
import type {
  FieldArrayWithId,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
} from "react-hook-form";
import { useFormContext, useWatch } from "react-hook-form";
import type { CartFormValues, CartFormOutput as CartSchema } from "../../services/schema/cart";
import { FormNumber, FormSelect } from "../forms/FormBase";
import { formatCurrency } from "../../services/cartService";
import { POS_PAYMENT_METHODS } from "../../constants/paymentMethods";
import { PaymentChips } from "./PaymentChips";

interface PaymentRowsProps {
  paymentFields: FieldArrayWithId<CartFormValues, "payment_splits", "id">[];
  appendPayment: UseFieldArrayAppend<CartFormValues, "payment_splits">;
  removePayment: UseFieldArrayRemove;
  readOnly?: boolean;
}

/**
 * The Payments of a Sale: the "Paiements" heading, one row per Payment
 * (Payment method, amount, remove button, Store credit chip on a gift-card row)
 * and the "+ payment" button. Read-only, one chip per Payment instead.
 *
 * Renders `Grid` items: place it directly inside a `Grid container`.
 */
export const PaymentRows = ({
  paymentFields,
  appendPayment,
  removePayment,
  readOnly = false,
}: PaymentRowsProps) => {
  const { control } = useFormContext<CartFormValues, unknown, CartSchema>();

  // Omit useWatch defaultValue: before mount RHF prefers it over form defaultValues.
  const paymentSplits = useWatch({
    control,
    name: "payment_splits",
  }) as CartSchema["payment_splits"] | undefined;

  const safePaymentSplits = paymentSplits ?? [];

  // Read-only (transaction details): one chip per Payment instead of the rows.
  if (readOnly) {
    return (
      <Grid size={{ xs: 12 }}>
        <PaymentChips payments={safePaymentSplits} />
      </Grid>
    );
  }

  return (
    <>
      <Grid size={{ xs: 12 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography variant="subtitle2">Paiements</Typography>
        </Box>
      </Grid>

      {paymentFields.map((payment, index) => (
        <Grid key={payment.id} size={{ xs: 12 }}>
          {safePaymentSplits[index]?.method === "giftcard" && (
            <Box sx={{ mb: 1 }}>
              <Chip
                size="small"
                color="secondary"
                label={`Avoir: ${safePaymentSplits[index]?.gift_card_barcode ?? "N/A"} - ${formatCurrency(Number(safePaymentSplits[index]?.gift_card_current_value || 0))}`}
              />
            </Box>
          )}
          <Box
            sx={{
              display: "flex",
              gap: 1,
              alignItems: "flex-start",
            }}
          >
            <Box sx={{ width: "42%" }}>
              <FormSelect
                label={`Mode de paiement #${index + 1}`}
                control={control}
                name={`payment_splits.${index}.method`}
                extraSelect={{
                  size: "small",
                  disabled:
                    readOnly || safePaymentSplits[index]?.method === "giftcard",
                }}
              >
                {POS_PAYMENT_METHODS.map((method) => (
                  <MenuItem
                    key={method.value}
                    value={method.value}
                    disabled={method.value === "giftcard"}
                  >
                    {method.label}
                  </MenuItem>
                ))}
              </FormSelect>
            </Box>
            <Box sx={{ width: "42%" }}>
              <FormNumber
                label="Montant (€)"
                control={control}
                name={`payment_splits.${index}.amount`}
                extra={{
                  size: "small",
                  disabled:
                    readOnly || safePaymentSplits[index]?.method === "giftcard",
                  slotProps: {
                    input: {
                      startAdornment: (
                        <Euro sx={{ mr: 1, color: "text.secondary" }} />
                      ),
                    },
                  },
                }}
              />
            </Box>
            {!readOnly && (
              <IconButton
                color="error"
                onClick={() => removePayment(index)}
                disabled={paymentFields.length <= 1}
                sx={{ mt: 0.5 }}
                size="small"
              >
                <Close />
              </IconButton>
            )}
          </Box>
        </Grid>
      ))}
      {!readOnly && (
        <Grid size={{ xs: 12 }}>
          <Button
            variant="outlined"
            size="small"
            type="button"
            onClick={() =>
              appendPayment({
                method: "cash",
                amount: 0,
                gift_card_barcode: undefined,
                gift_card_id: undefined,
              })
            }
          >
            + payment
          </Button>
        </Grid>
      )}
    </>
  );
};
