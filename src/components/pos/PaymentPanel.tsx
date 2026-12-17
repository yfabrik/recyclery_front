import { Payment, QrCodeScanner } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Grid,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import type {
  FieldArrayWithId,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
} from "react-hook-form";
import { useFormContext, useWatch } from "react-hook-form";
import type { CartFormValues, CartFormOutput as CartSchema } from "../../services/schema/cart";
import { FormInput, FormNumber } from "../forms/FormBase";
import {
  formatCurrency,
  getCartTotalWithGlobalPromotion,
  getPaymentBalance,
  getTotalPaid,
} from "../../services/cartService";
import { getSubmitButtonState } from "./paymentSubmitButton";
import { PaymentRows } from "./PaymentRows";

interface PaymentPanelProps {
  paymentFields: FieldArrayWithId<CartFormValues, "payment_splits", "id">[];
  appendPayment: UseFieldArrayAppend<CartFormValues, "payment_splits">;
  removePayment: UseFieldArrayRemove;
  giftCardScanInput: string;
  setGiftCardScanInput: (value: string) => void;
  onScanGiftCard: () => void;
  readOnly?: boolean;
  showSubmitButton?: boolean;
}

export const PaymentPanel = ({
  paymentFields,
  appendPayment,
  removePayment,
  giftCardScanInput,
  setGiftCardScanInput,
  onScanGiftCard,
  readOnly = false,
  showSubmitButton = true,
}: PaymentPanelProps) => {
  const {
    control,
    setValue,
    formState: { isSubmitting },
  } = useFormContext<CartFormValues, unknown, CartSchema>();

  // Omit useWatch defaultValue: before mount RHF prefers it over form defaultValues.
  // The form's own (input) values: a Payment's amount is "" while its field is empty.
  const cart: CartFormValues["cart"] | undefined = useWatch({ control, name: "cart" });
  const paymentSplits: CartFormValues["payment_splits"] | undefined = useWatch({
    control,
    name: "payment_splits",
  });
  const globalPromotion: CartFormValues["global_promotion"] | undefined = useWatch({
    control,
    name: "global_promotion",
  });

  const safeCart = cart ?? [];
  const safePaymentSplits = paymentSplits ?? [];
  const safeGlobalPromotion = globalPromotion ?? { type: "percent" as const, value: 0 };

  const cartTotal = getCartTotalWithGlobalPromotion(safeCart, safeGlobalPromotion);
  const paymentBalance = getPaymentBalance(getTotalPaid(safePaymentSplits), cartTotal);
  // Reads back the Payment methods before the Sale is recorded.
  const submitButton = getSubmitButtonState({
    hasItems: safeCart.length > 0,
    cartTotal,
    payments: safePaymentSplits,
    isSubmitting,
  });

  return (
    <Paper sx={{ p: 2 }}>
      <Grid container spacing={2} sx={{ mt: 1 }}>
        {!readOnly && (
          <Grid size={{ xs: 12 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Gift Card / Avoir
            </Typography>
            <Box sx={{ display: "flex", gap: 1 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Scanner ou saisir le code-barres de l'avoir..."
                value={giftCardScanInput}
                onChange={(e) => setGiftCardScanInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && onScanGiftCard()}
                slotProps={{
                  input: {
                    startAdornment: (
                      <QrCodeScanner sx={{ mr: 1, color: "text.secondary" }} />
                    ),
                  },
                }}
              />
              <Button
                variant="contained"
                size="small"
                type="button"
                onClick={onScanGiftCard}
                sx={{ minWidth: 96 }}
                disabled={giftCardScanInput.trim().length < 1}
              >
                Scanner
              </Button>
            </Box>
          </Grid>
        )}

        <PaymentRows
          paymentFields={paymentFields}
          appendPayment={appendPayment}
          removePayment={removePayment}
          readOnly={readOnly}
        />
        <Grid size={{ xs: 12 }}>
          <Stack spacing={2}>
            <Box sx={{ display: "flex", gap: 1 }}>
              <FormNumber
                label="Remise globale"
                control={control}
                name="global_promotion.value"
                extra={{ size: "small", disabled: readOnly }}
              />
              <ToggleButtonGroup
                exclusive
                size="small"
                color="primary"
                aria-label="Type de remise"
                value={safeGlobalPromotion.type}
                disabled={readOnly}
                // null when the pressed button is clicked again: keep the type.
                onChange={(_, type) =>
                  type &&
                  setValue("global_promotion.type", type, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              >
                <ToggleButton value="percent" sx={{ px: 2 }}>
                  %
                </ToggleButton>
                <ToggleButton value="fixed" sx={{ px: 2 }}>
                  €
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>
            <FormInput
              control={control}
              label="Code postal"
              name="customer_postal_code"
              extra={{ size: "small", disabled: readOnly }}
            />
          </Stack>
        </Grid>
        {paymentBalance.change > 0 && (
          <Grid size={{ xs: 12 }}>
            <Alert severity="info">
              Rendu à donner: {formatCurrency(paymentBalance.change)}
            </Alert>
          </Grid>
        )}
        {paymentBalance.remaining > 0 && safeCart.length > 0 && (
          <Grid size={{ xs: 12 }}>
            <Alert severity="warning">
              Reste à payer: {formatCurrency(paymentBalance.remaining)}
            </Alert>
          </Grid>
        )}

        <Grid size={{ xs: 12 }}>
          <Typography variant="body2" color="text.secondary">
            Total payé: {formatCurrency(paymentBalance.paid)} /{" "}
            {formatCurrency(paymentBalance.due)}
          </Typography>
        </Grid>

        <Grid size={{ xs: 12 }}></Grid>
      </Grid>
      {!readOnly && showSubmitButton && (
        <Button
          fullWidth
          variant="contained"
          size="large"
          color={submitButton.color}
          startIcon={<Payment />}
          type="submit"
          disabled={submitButton.disabled}
          sx={{ mb: 2 }}
        >
          {submitButton.label}
        </Button>
      )}
    </Paper>
  );
};
