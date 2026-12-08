import { Payment, QrCodeScanner } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Grid,
  Paper,
  Switch,
  TextField,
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
        <Grid size={{ xs: 10 }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Promotion globale panier
          </Typography>
          <Box sx={{ display: "flex", gap: 1 }}>
            <Box
              sx={{
                width: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  height: "100%",
                  width: "100%",
                }}
              >
                <Typography variant="body2">% </Typography>
                <Switch
                  checked={safeGlobalPromotion.type === "fixed"}
                  disabled={readOnly}
                  onChange={(_, checked) =>
                    setValue(
                      "global_promotion.type",
                      checked ? "fixed" : "percent",
                      { shouldDirty: true, shouldValidate: true },
                    )
                  }
                  size="small"
                />
                <Typography variant="body2">€</Typography>
              </Box>
            </Box>
            <Box sx={{ width: "50%" }}>
              <FormNumber
                label="Valeur"
                control={control}
                name="global_promotion.value"
                extra={{
                  size: "small",
                  disabled: readOnly,
                }}
              />
            </Box>
          </Box>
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

        <Grid size={{ xs: 12, md: 6 }}>
          <FormInput
            control={control}
            label="Code Postal"
            name="customer_postal_code"
            extra={{ disabled: readOnly }}
          />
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
