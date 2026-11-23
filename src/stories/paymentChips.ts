import { within } from "storybook/test";
import { formatCurrency } from "../services/cartService";
import { normalizeMoneyText } from "./matchCurrency";

type Screen = ReturnType<typeof within>;

/** The read-only Payment chips under the "Paiements" heading, in order. */
export const getPaymentChips = (screen: Screen) =>
  within(screen.getByRole("list", { name: "Paiements" })).getAllByRole(
    "listitem",
  );

/** The chips' text, in order, money spaces normalised. */
export const paymentChipTexts = (chips: readonly HTMLElement[]) =>
  chips.map((chip) => normalizeMoneyText(chip.textContent ?? ""));

/** What one Payment chip reads ("Carte bancaire · 20,98 €"), money spaces normalised. */
export const paymentChipText = (label: string, amount: number) =>
  normalizeMoneyText(`${label} · ${formatCurrency(amount)}`);
