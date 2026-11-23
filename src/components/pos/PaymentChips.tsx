import { Box, Chip, Typography } from "@mui/material";
import { useId } from "react";
import { getPaymentMethod } from "../../constants/paymentMethods";
import { formatCurrency, getEnteredAmount } from "../../services/cartService";
import type { PaymentSplitValues } from "../../services/schema/cart";

interface PaymentChipsProps {
  /** The Payments of the Sale, in order. A Payment with no Payment method gets no chip. */
  payments: readonly PaymentSplitValues[];
}

/**
 * The Payments of a Sale, read-only: the "Paiements" heading and one chip per
 * Payment with the Payment method's icon, label and colour and the amount
 * ("Carte bancaire · 20,98 €"). Store credit shows the same way ("Avoir · 15,00 €").
 */
export const PaymentChips = ({ payments }: PaymentChipsProps) => {
  const headingId = useId();

  const chips = payments.flatMap((payment, index) => {
    const method = payment.method && getPaymentMethod(payment.method);
    if (!method) return [];
    return [{ key: index, method, amount: getEnteredAmount(payment) }];
  });

  return (
    <>
      <Typography id={headingId} variant="subtitle2" sx={{ mb: 1 }}>
        Paiements
      </Typography>
      {chips.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Aucun paiement
        </Typography>
      ) : (
        <Box
          component="ul"
          aria-labelledby={headingId}
          sx={{
            listStyle: "none",
            m: 0,
            p: 0,
            display: "flex",
            flexWrap: "wrap",
            gap: 1,
          }}
        >
          {chips.map(({ key, method, amount }) => (
            <li key={key}>
              <Chip
                icon={method.icon}
                color={method.color}
                label={`${method.label} · ${formatCurrency(amount)}`}
              />
            </li>
          ))}
        </Box>
      )}
    </>
  );
};
