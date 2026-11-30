import { Close, Euro } from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  Grid,
  IconButton,
  Typography,
} from "@mui/material";
import type {
  FieldArrayWithId,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
} from "react-hook-form";
import { useFormContext, useWatch } from "react-hook-form";
import {
  emptyPaymentSplit,
  type CartFormValues,
  type CartFormOutput as CartSchema,
} from "../../services/schema/cart";
import { FormNumber } from "../forms/FormBase";
import {
  formatCurrency,
  hasPaymentMissingMethod,
} from "../../services/cartService";
import { PaymentChips } from "./PaymentChips";
import { PaymentMethodTiles } from "./PaymentMethodTiles";

interface PaymentRowsProps {
  paymentFields: FieldArrayWithId<CartFormValues, "payment_splits", "id">[];
  appendPayment: UseFieldArrayAppend<CartFormValues, "payment_splits">;
  removePayment: UseFieldArrayRemove;
  readOnly?: boolean;
}

/**
 * The Payments of a Sale: the "Paiements" heading, one row per Payment
 * (Payment method tiles, or the Store credit chip on a gift-card row, then the
 * amount and the remove button) and the "+ paiement" button. Read-only, one chip
 * per Payment instead.
 *
 * No Payment method is pre-selected: while a Payment with an amount has none, the
 * heading asks the cashier to choose it.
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
  // The form's own (input) values: a Payment's amount is "" while its field is empty.
  const paymentSplits: CartFormValues["payment_splits"] | undefined = useWatch({
    control,
    name: "payment_splits",
  });

  const safePaymentSplits = paymentSplits ?? [];

  // Read-only (transaction details): one chip per Payment instead of the rows.
  if (readOnly) {
    return (
      <Grid size={{ xs: 12 }}>
        <PaymentChips payments={safePaymentSplits} />
      </Grid>
    );
  }

  const isMissingMethod = hasPaymentMissingMethod(safePaymentSplits);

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
          <Typography variant="subtitle2">
            {isMissingMethod
              ? "Choisissez le mode de paiement du client"
              : "Paiements"}
          </Typography>
        </Box>
      </Grid>

      {paymentFields.map((payment, index) => {
        const isGiftCard = safePaymentSplits[index]?.method === "giftcard";
        return (
          <Grid
            key={payment.id}
            size={{ xs: 12 }}
            role="group"
            aria-label={`Paiement ${index + 1}`}
          >
            {/* A gift-card row comes from the scan field: its Store credit chip replaces the tiles. */}
            {isGiftCard ? (
              <Chip
                size="small"
                color="secondary"
                label={`Avoir: ${safePaymentSplits[index]?.gift_card_barcode ?? "N/A"} - ${formatCurrency(Number(safePaymentSplits[index]?.gift_card_current_value || 0))}`}
              />
            ) : (
              <PaymentMethodTiles index={index} />
            )}
            <Box
              sx={{
                display: "flex",
                gap: 1,
                alignItems: "flex-start",
                mt: 1,
              }}
            >
              <Box sx={{ flex: 1 }}>
                <FormNumber
                  label="Montant (€)"
                  control={control}
                  name={`payment_splits.${index}.amount`}
                  extra={{
                    size: "small",
                    disabled: isGiftCard,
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
              <IconButton
                color="error"
                aria-label={`Retirer le paiement ${index + 1}`}
                onClick={() => removePayment(index)}
                disabled={paymentFields.length <= 1}
                sx={{ mt: 0.5 }}
                size="small"
              >
                <Close />
              </IconButton>
            </Box>
          </Grid>
        );
      })}
      <Grid size={{ xs: 12 }}>
        <Button
          variant="outlined"
          size="small"
          type="button"
          fullWidth
          onClick={() => appendPayment(emptyPaymentSplit())}
        >
          + paiement
        </Button>
      </Grid>
    </>
  );
};
