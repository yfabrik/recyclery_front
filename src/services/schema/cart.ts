import z from "zod";
import { postalSchema } from "../../interfaces/ZodTypes";
import {
  formatCurrency,
  getCartTotalWithGlobalPromotion,
  isPaymentInsufficient,
  isPaymentMissingMethod,
  roundCurrency,
} from "../cartService";

const PAYMENT_METHOD_REQUIRED_MESSAGE = "Choisissez le mode de paiement";

/**
 * One Payment of the Sale.
 * - `method` is null until the cashier picks it (no Payment method is pre-selected). Null, not
 *   undefined: react-hook-form would read an undefined field back from the form's default values.
 * - `amount` is "" while the field is empty and counts as 0.
 * A Payment with an amount needs a Payment method; one with no amount needs none and is dropped
 * when the Sale is recorded. That rule is a refinement, not a required enum: a type error here
 * would make zod skip the form-level total check.
 */
const paymentSplitSchema = z
  .object({
    method: z.enum(["cash", "card", "check", "giftcard", "transfer"]).nullable(),
    amount: z
      .union([z.literal(""), z.number().nonnegative()])
      .transform((amount) => (amount === "" ? 0 : amount)),
    gift_card_barcode: z.string().optional(),
    gift_card_id: z.number().optional(),
    gift_card_current_value: z.number().optional(),
  })
  .superRefine((split, ctx) => {
    if (isPaymentMissingMethod(split)) {
      ctx.addIssue({
        code: "custom",
        path: ["method"],
        message: PAYMENT_METHOD_REQUIRED_MESSAGE,
      });
    }
  });

export const itemSchema = z.object({
  quantity: z.number().nonnegative(),
  price: z.number().nonnegative(),
  name: z.string(),
  category_name: z.string(),
  subcategory_name: z.string(),
  barcode: z.string(),
  category_id: z.number().positive(),
  subcategory_id: z.number().positive().nullish(),
  description: z.string().nullish(),
  weight: z.number(),
  promotion: z.number(),
  bundlePrice: z.number().nullish(),
  bundleQuantity: z.number().nullish(),
});

export const cartFormSchema = z
  .object({
    cart: z.array(itemSchema).min(1, "le panier doit avoir au moins un article"),
    global_promotion: z.object({
      type: z.enum(["percent", "fixed"]),
      value: z.number().nonnegative(),
    }),    
    payment_splits: z
      .array(paymentSplitSchema)
      .min(1, "au moins un mode de paiement est requis"),
    customer_postal_code: z.union([
      z.literal(""),
      postalSchema("format invalide"),
    ]),
  })
  .superRefine((data, ctx) => {
    const totalCart = getCartTotalWithGlobalPromotion(
      data.cart,
      data.global_promotion,
    );
    const totalPaid = data.payment_splits.reduce(
      (sum, split) => sum + split.amount,
      0,
    );
    if (isPaymentInsufficient(totalPaid, totalCart)) {
      ctx.addIssue({
        code: "too_small",
        minimum: roundCurrency(totalCart),
        origin: "number",
        path: ["payment_splits"],
        message: `Le montant payé ne peut pas être inférieur au total du panier (${formatCurrency(roundCurrency(totalCart))})`,
      });
    }
    if (data.global_promotion.type === "percent" && data.global_promotion.value > 100) {
      ctx.addIssue({
        code: "too_big",
        maximum: 100,
        origin: "number",
        path: ["global_promotion.value"],
        message: "La promotion ne peut pas être supérieure à 100%",
      });
    }
  });

export type CartFormOutput = z.infer<typeof cartFormSchema>;
export type CartFormValues = z.input<typeof cartFormSchema>;
export type CartItemInput = z.input<typeof itemSchema>;
export type CartItem = z.infer<typeof itemSchema>;

/**
 * A Payment as the form holds it: `method` null until chosen, `amount` "" while empty. The
 * parsed Payment (`CartFormOutput`) fits it too.
 */
export type PaymentSplitValues = CartFormValues["payment_splits"][number];

/** A new Payment (fresh till, after a Sale, "Ajouter un paiement"): no Payment method and an empty amount. */
export const emptyPaymentSplit = (): PaymentSplitValues => ({
  method: null,
  amount: "",
});
