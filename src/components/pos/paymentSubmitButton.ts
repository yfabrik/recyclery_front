import type { ButtonProps, ChipProps } from "@mui/material";
import {
  getPaymentMethodColor,
  getPaymentMethodLabel,
  type PaymentMethodValue,
} from "../../constants/paymentMethods";
import {
  formatCurrency,
  hasPaymentMissingMethod,
  isPaymentInsufficient,
  isRecordedPayment,
  roundCurrency,
} from "../../services/cartService";

type PaymentMethodColor = NonNullable<ChipProps["color"]>;
type SubmitButtonColor = NonNullable<ButtonProps["color"]>;

/** MUI Button has no "default" colour (the Mixte chip's): it falls back to primary. */
const BUTTON_COLOR_BY_METHOD_COLOR = {
  default: "primary",
  primary: "primary",
  secondary: "secondary",
  error: "error",
  info: "info",
  success: "success",
  warning: "warning",
} as const satisfies Record<PaymentMethodColor, SubmitButtonColor>;

/** A Payment as the till's form holds it: no Payment method until chosen, "" while the amount is empty. */
type SubmitPayment = {
  method?: PaymentMethodValue | null;
  amount?: number | "" | null;
};

export type PaymentSubmitButton = {
  label: string;
  disabled: boolean;
  color: SubmitButtonColor;
};

const CHOOSE_PAYMENT_METHOD = "Choisir un mode de paiement";

const blocked = (label: string): PaymentSubmitButton => ({
  label,
  disabled: true,
  color: "primary",
});

/** One mode: its label; two: both joined with " + "; three or more: "paiement mixte". */
const nameModes = (modes: readonly PaymentMethodValue[]) =>
  modes.length <= 2
    ? modes.map((mode) => getPaymentMethodLabel(mode)).join(" + ")
    : "paiement mixte";

/**
 * What the till's submit button says before the cashier records the Sale, so a wrong
 * Payment method is visible at the last moment:
 * - empty cart: disabled "Encaisser";
 * - a Payment with an amount and no Payment method, or Payments short of the total while no
 *   Payment has a mode yet (the untouched till): disabled "Choisir un mode de paiement";
 * - otherwise short of the total: disabled "Montant insuffisant" (a Payment with no amount
 *   needs no mode, so a stray empty "+ paiement" does not ask for one);
 * - otherwise enabled "Encaisser <total> · <modes>" ("Encaisser 20,98 € · Carte bancaire"), in
 *   the mode's colour when there is a single one, primary otherwise. Store credit counts as a
 *   mode; Payments with no amount are ignored.
 */
export const getPaymentSubmitButton = ({
  hasItems,
  cartTotal,
  payments,
}: {
  hasItems: boolean;
  cartTotal: number;
  payments: readonly SubmitPayment[];
}): PaymentSubmitButton => {
  if (!hasItems) return blocked("Encaisser");
  if (hasPaymentMissingMethod(payments)) return blocked(CHOOSE_PAYMENT_METHOD);

  const totalPaid = payments.reduce(
    (sum, payment) => sum + (Number(payment.amount) || 0),
    0,
  );
  if (isPaymentInsufficient(totalPaid, cartTotal)) {
    return blocked(
      payments.every((payment) => payment.method == null)
        ? CHOOSE_PAYMENT_METHOD
        : "Montant insuffisant",
    );
  }

  const modes = [
    ...new Set(payments.filter(isRecordedPayment).map((payment) => payment.method)),
  ];
  const [onlyMode] = modes;
  const encaisser = `Encaisser ${formatCurrency(roundCurrency(cartTotal))}`;
  return {
    label: modes.length === 0 ? encaisser : `${encaisser} · ${nameModes(modes)}`,
    disabled: false,
    color:
      modes.length === 1 && onlyMode
        ? BUTTON_COLOR_BY_METHOD_COLOR[getPaymentMethodColor(onlyMode)]
        : "primary",
  };
};
