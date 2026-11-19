import { describe, expect, it } from "vitest";
import { normalizeMoneyText } from "../../stories/matchCurrency";
import {
  breakdownTotal,
  formatSignedCurrency,
  paymentMethodBreakdown,
  transactionTypeBreakdown,
} from "./historyBreakdown";

const money = (amount: number) => normalizeMoneyText(formatSignedCurrency(amount));

describe("formatSignedCurrency", () => {
  it("formats euros the French way", () => {
    expect(money(340)).toBe("340,00 €");
    expect(money(1234.5)).toBe("1 234,50 €");
  });

  it("shows an outflow with a minus sign, not a hyphen", () => {
    expect(money(-12.5)).toBe("−12,50 €");
  });

  it("never signs zero", () => {
    expect(money(0)).toBe("0,00 €");
    expect(money(-0)).toBe("0,00 €");
  });
});

describe("paymentMethodBreakdown", () => {
  it("labels each method from the front's constants, in the server's order", () => {
    const rows = paymentMethodBreakdown([
      { key: "card", count: 3, amount: 120 },
      { key: "mixed", count: 2, amount: 80.5 },
      { key: "cash", count: 2, amount: -4 },
    ]);
    expect(rows.map(({ key, label, count, amount }) => ({ key, label, count, amount }))).toEqual([
      { key: "card", label: "Carte bancaire", count: 3, amount: 120 },
      { key: "mixed", label: "Mixte", count: 2, amount: 80.5 },
      { key: "cash", label: "Espèces", count: 2, amount: -4 },
    ]);
    expect(rows.every((row) => row.icon)).toBe(true);
  });
});

describe("transactionTypeBreakdown", () => {
  it("labels Sales and Refunds, and keeps a Refund's amount negative", () => {
    const rows = transactionTypeBreakdown([
      { key: "sell", count: 5, amount: 200.5 },
      { key: "refund", count: 1, amount: -12 },
    ]);
    expect(rows.map(({ label, count, amount }) => ({ label, count, amount }))).toEqual([
      { label: "Vente", count: 5, amount: 200.5 },
      { label: "Remboursement", count: 1, amount: -12 },
    ]);
  });
});

describe("breakdownTotal", () => {
  it("adds up the counts and the net amount, to the cent", () => {
    expect(
      breakdownTotal([
        { count: 2, amount: 0.1 },
        { count: 1, amount: 0.2 },
        { count: 1, amount: -0.05 },
      ]),
    ).toEqual({ count: 4, amount: 0.25 });
  });

  it("is zero with no rows", () => {
    expect(breakdownTotal([])).toEqual({ count: 0, amount: 0 });
  });
});
