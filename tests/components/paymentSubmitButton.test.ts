import { describe, expect, it } from "vitest";
import { getSubmitButtonState } from "../../src/components/pos/paymentSubmitButton";
import { normalizeMoneyText } from "../../src/stories/matchCurrency";

const TOTAL = 20.98;

const button = (
  payments: Parameters<typeof getSubmitButtonState>[0]["payments"],
  { hasItems = true, cartTotal = TOTAL, isSubmitting = false } = {},
) => {
  const result = getSubmitButtonState({ hasItems, cartTotal, payments, isSubmitting });
  return { ...result, label: normalizeMoneyText(result.label) };
};

describe("getSubmitButtonState", () => {
  it("empty cart: disabled, as today", () => {
    expect(button([{ method: null, amount: "" }], { hasItems: false, cartTotal: 0 })).toEqual({
      label: "Encaisser",
      disabled: true,
      color: "primary",
    });
  });

  it("untouched till (no mode, no amount): disabled, asks for the Payment method", () => {
    expect(button([{ method: null, amount: "" }])).toEqual({
      label: "Choisir un mode de paiement",
      disabled: true,
      color: "primary",
    });
    expect(
      button([
        { method: null, amount: "" },
        { method: null, amount: "" },
      ]),
    ).toMatchObject({ label: "Choisir un mode de paiement", disabled: true });
  });

  it("an amount with no Payment method: disabled, even when the total is covered", () => {
    expect(button([{ method: null, amount: TOTAL }])).toMatchObject({
      label: "Choisir un mode de paiement",
      disabled: true,
    });
    expect(
      button([
        { method: "card", amount: TOTAL },
        { method: null, amount: 1 },
      ]),
    ).toMatchObject({ label: "Choisir un mode de paiement", disabled: true });
  });

  it("cash 10 + a stray empty Payment, short of the total: Montant insuffisant", () => {
    // A Payment with no amount needs no mode: it does not ask for one.
    expect(
      button([
        { method: "cash", amount: 10 },
        { method: null, amount: "" },
      ]),
    ).toEqual({ label: "Montant insuffisant", disabled: true, color: "primary" });
  });

  it("short of the total with every mode chosen: Montant insuffisant", () => {
    expect(button([{ method: "card", amount: "" }])).toEqual({
      label: "Montant insuffisant",
      disabled: true,
      color: "primary",
    });
    expect(button([{ method: "cash", amount: 20.97 }])).toMatchObject({
      label: "Montant insuffisant",
      disabled: true,
    });
  });

  it("one Payment method: its label and its colour", () => {
    expect(button([{ method: "card", amount: TOTAL }])).toEqual({
      label: "Encaisser 20,98 € · Carte bancaire",
      disabled: false,
      color: "primary",
    });
    expect(button([{ method: "cash", amount: 50 }])).toEqual({
      label: "Encaisser 20,98 € · Espèces",
      disabled: false,
      color: "success",
    });
    expect(button([{ method: "check", amount: TOTAL }]).color).toBe("info");
    expect(button([{ method: "transfer", amount: TOTAL }]).color).toBe("warning");
    expect(button([{ method: "giftcard", amount: TOTAL }])).toEqual({
      label: "Encaisser 20,98 € · Avoir",
      disabled: false,
      color: "secondary",
    });
  });

  it("the same mode twice counts once", () => {
    expect(
      button([
        { method: "cash", amount: 10 },
        { method: "cash", amount: 10.98 },
      ]),
    ).toEqual({
      label: "Encaisser 20,98 € · Espèces",
      disabled: false,
      color: "success",
    });
  });

  it("two Payment methods: both labels in order, primary colour", () => {
    expect(
      button([
        { method: "cash", amount: 10 },
        { method: "card", amount: 10.98 },
      ]),
    ).toEqual({
      label: "Encaisser 20,98 € · Espèces + Carte bancaire",
      disabled: false,
      color: "primary",
    });
  });

  it("Store credit counts as a Payment method", () => {
    expect(
      button([
        { method: "giftcard", amount: 15 },
        { method: "card", amount: 5.98 },
      ]),
    ).toMatchObject({
      label: "Encaisser 20,98 € · Avoir + Carte bancaire",
      disabled: false,
      color: "primary",
    });
  });

  it("three or more Payment methods: paiement mixte, primary colour", () => {
    expect(
      button([
        { method: "cash", amount: 5 },
        { method: "card", amount: 5 },
        { method: "check", amount: 10.98 },
      ]),
    ).toEqual({
      label: "Encaisser 20,98 € · paiement mixte",
      disabled: false,
      color: "primary",
    });
  });

  it("Payments with no amount are ignored when naming the modes", () => {
    expect(
      button([
        { method: "card", amount: TOTAL },
        { method: "cash", amount: "" },
        { method: "check", amount: 0 },
        { method: null, amount: "" },
      ]),
    ).toEqual({
      label: "Encaisser 20,98 € · Carte bancaire",
      disabled: false,
      color: "primary",
    });
  });

  it("while the Sale is being recorded: disabled, same label and colour (no double click)", () => {
    expect(button([{ method: "cash", amount: 50 }], { isSubmitting: true })).toEqual({
      label: "Encaisser 20,98 € · Espèces",
      disabled: true,
      color: "success",
    });
  });

  it("names the rounded Sale total, not what was handed over", () => {
    expect(button([{ method: "cash", amount: 50 }], { cartTotal: 7.77 * 3 * 0.9 }).label).toBe(
      "Encaisser 20,98 € · Espèces",
    );
  });
});
