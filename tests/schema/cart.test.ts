import { describe, expect, it } from "vitest";
import {
  cartFormSchema,
  emptyPaymentSplit,
  type CartFormValues,
} from "../../src/services/schema/cart";
import { buildTransactionBody } from "../../src/services/mapper/cart";
import {
  formatCurrency,
  getCartTotalWithGlobalPromotion,
  roundCurrency,
} from "../../src/services/cartService";
import {
  buildCartForm,
  fractionalGlobalPromo10Form,
  makeCartItem,
  multiPayForm,
} from "../../src/stories/fixtures/posCart";

describe("cartFormSchema payment gate", () => {
  it("accepts pay equal to rounded due with float noise", () => {
    const result = cartFormSchema.safeParse(fractionalGlobalPromo10Form);
    expect(result.success).toBe(true);
  });

  it("rejects underpay", () => {
    const due = roundCurrency(
      getCartTotalWithGlobalPromotion(fractionalGlobalPromo10Form.cart, {
        type: "percent",
        value: 10,
      }),
    );
    const result = cartFormSchema.safeParse({
      ...fractionalGlobalPromo10Form,
      payment_splits: [{ method: "cash", amount: due - 0.01 }],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(
        result.error.issues.some((issue) =>
          issue.path.includes("payment_splits"),
        ),
      ).toBe(true);
    }
  });

  it("accepts multi-method splits that sum to due", () => {
    const result = cartFormSchema.safeParse(multiPayForm);
    expect(result.success).toBe(true);
  });

  it("accepts classic 0.10 float cart when paying rounded total", () => {
    const form = buildCartForm(
      [
        makeCartItem({ name: "A", price: 0.1, quantity: 3 }),
        makeCartItem({ name: "B", price: 0.1, quantity: 3, barcode: "B" }),
        makeCartItem({ name: "C", price: 0.1, quantity: 3, barcode: "C" }),
      ],
      { paidWith: "cash" },
    );
    expect(form.payment_splits[0]?.amount).toBe(0.9);
    expect(cartFormSchema.safeParse(form).success).toBe(true);
  });
});

describe("cartFormSchema Payment method", () => {
  const due = roundCurrency(
    getCartTotalWithGlobalPromotion(
      fractionalGlobalPromo10Form.cart,
      fractionalGlobalPromo10Form.global_promotion,
    ),
  );

  const withPayments = (
    payment_splits: CartFormValues["payment_splits"],
  ): CartFormValues => ({ ...fractionalGlobalPromo10Form, payment_splits });

  it("rejects a Payment with an amount and no Payment method, in French", () => {
    const result = cartFormSchema.safeParse(
      withPayments([{ method: null, amount: due }]),
    );

    expect(result.success).toBe(false);
    const methodIssues = result.error?.issues.filter(
      (issue) => issue.path.join(".") === "payment_splits.0.method",
    );
    expect(methodIssues?.map((issue) => issue.message)).toEqual([
      "Choisissez le mode de paiement",
    ]);
  });

  it("names the Payment that has no Payment method among several", () => {
    const result = cartFormSchema.safeParse(
      withPayments([
        { method: "cash", amount: 10 },
        { method: null, amount: due - 10 },
      ]),
    );

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual([
      "payment_splits.1.method",
    ]);
  });

  it("still checks the total when a Payment has no Payment method", () => {
    const result = cartFormSchema.safeParse(
      withPayments([{ method: null, amount: 1 }]),
    );

    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual([
      "payment_splits.0.method",
      "payment_splits",
    ]);
  });

  it("accepts a new Payment (no amount, no Payment method) and leaves it out of the API body", () => {
    const result = cartFormSchema.safeParse(
      withPayments([emptyPaymentSplit(), { method: "card", amount: due }]),
    );

    expect(result.success).toBe(true);
    const body = buildTransactionBody(result.data!, 101);
    expect(body.payments).toEqual([
      { method: "card", amount: due, gift_card_code: undefined },
    ]);
    expect(body.payment_amount).toBe(due);
  });

  it("does not block a gift card covering the whole Sale", () => {
    const result = cartFormSchema.safeParse(
      withPayments([
        emptyPaymentSplit(),
        {
          method: "giftcard",
          amount: due,
          gift_card_barcode: "GC-0042",
          gift_card_id: 42,
          gift_card_current_value: 50,
        },
      ]),
    );

    expect(result.success).toBe(true);
    expect(buildTransactionBody(result.data!, 101).payments).toEqual([
      { method: "giftcard", amount: due, gift_card_code: "GC-0042" },
    ]);
  });

  it("counts an empty amount as 0", () => {
    const paid = cartFormSchema.safeParse(
      withPayments([
        { method: "cash", amount: "" },
        { method: "card", amount: due },
      ]),
    );
    expect(paid.success).toBe(true);
    expect(paid.data?.payment_splits[0]).toEqual({ method: "cash", amount: 0 });

    const unpaid = cartFormSchema.safeParse(
      withPayments([{ method: "cash", amount: "" }]),
    );
    expect(unpaid.error?.issues.map((issue) => issue.message)).toEqual([
      `Le montant payé ne peut pas être inférieur au total du panier (${formatCurrency(due)})`,
    ]);
  });
});
