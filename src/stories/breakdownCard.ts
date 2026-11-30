import { within } from "storybook/test";
import { normalizeMoneyText } from "./matchCurrency";

const text = (element: Element) => normalizeMoneyText(element.textContent ?? "");

/**
 * What a `BreakdownCard` shows, found by its title, for play functions: the header's
 * total ("3 transactions · 57,50 €", null when it shows none) and each row's text
 * ("Espèces · 2 · −4,00 €"), NBSP-normalized.
 */
export const readBreakdownCard = (container: HTMLElement, title: string) => {
  const card = within(container).getByRole("region", { name: title });
  const total = within(card).queryByTestId("breakdown-total");
  return {
    card,
    total: total && text(total),
    rows: within(card).queryAllByRole("listitem").map(text),
  };
};
