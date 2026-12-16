import type { ButtonProps, ChipProps } from "@mui/material";
import {
  getPaymentMethodColor,
  getPaymentMethodLabel,
  type PaymentMethodValue,
} from "../../constants/paymentMethods";
import {
  formatCurrency,
  getTotalPaid,
  hasPaymentMissingMethod,
  isPaymentInsufficient,
  isRecordedPayment,
  roundCurrency,
} from "../../services/cartService";
import type { PaymentSplitValues } from "../../services/schema/cart";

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

/** What the till's submit button shows: its label, whether it is disabled, and its colour. */
export type SubmitButtonState = {
  label: string;
  disabled: boolean;
  color: SubmitButtonColor;
};

const CHOOSE_PAYMENT_METHOD = "Choisir un mode de paiement";

const blocked = (label: string): SubmitButtonState => ({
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
 *   needs no mode, so a stray empty added Payment does not ask for one);
 * - otherwise enabled "Encaisser <total> · <modes>" ("Encaisser 20,98 € · Carte bancaire"), in
 *   the mode's colour when there is a single one, primary otherwise. Store credit counts as a
 *   mode; Payments with no amount are ignored.
 *
 * While the Sale is being recorded (`isSubmitting`) the button keeps its label and colour
 * but is disabled, so a double click cannot record it twice.
 */
export const getSubmitButtonState = ({
  hasItems,
  cartTotal,
  payments,
  isSubmitting = false,
}: {
  hasItems: boolean;
  cartTotal: number;
  payments: readonly PaymentSplitValues[];
  isSubmitting?: boolean;
}): SubmitButtonState => {
  if (!hasItems) return blocked("Encaisser");
  if (hasPaymentMissingMethod(payments)) return blocked(CHOOSE_PAYMENT_METHOD);

  if (isPaymentInsufficient(getTotalPaid(payments), cartTotal)) {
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
    disabled: isSubmitting,
    color:
      modes.length === 1 && onlyMode
        ? BUTTON_COLOR_BY_METHOD_COLOR[getPaymentMethodColor(onlyMode)]
        : "primary",
  };
};
