import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { formatCurrency } from "../../services/cartService";
import { normalizeMoneyText } from "../../stories/matchCurrency";
import { PaymentChips } from "./PaymentChips";

const meta = {
  title: "POS/PaymentChips",
  component: PaymentChips,
  tags: ["autodocs"],
} satisfies Meta<typeof PaymentChips>;

export default meta;

type Story = StoryObj<typeof meta>;

const chipTexts = (list: HTMLElement) =>
  within(list)
    .getAllByRole("listitem")
    .map((item) => normalizeMoneyText(item.textContent ?? ""));

const chipText = (label: string, amount: number) =>
  normalizeMoneyText(`${label} · ${formatCurrency(amount)}`);

export const OneChipPerPaymentMethod: Story = {
  args: {
    payments: [
      { method: "cash", amount: 10 },
      { method: "card", amount: 20.98 },
      { method: "check", amount: 5 },
      { method: "transfer", amount: 7.5 },
      { method: "giftcard", amount: 15 },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole("list", { name: "Paiements" });
    await expect(chipTexts(list)).toEqual([
      chipText("Espèces", 10),
      chipText("Carte bancaire", 20.98),
      chipText("Chèque", 5),
      chipText("Virement", 7.5),
      chipText("Avoir", 15),
    ]);

    // Icon and colour come from PAYMENT_METHODS, in the order of the Payments.
    const expected = [
      { icon: "PaymentsIcon", colorClass: "MuiChip-colorSuccess" },
      { icon: "CreditCardIcon", colorClass: "MuiChip-colorPrimary" },
      { icon: "ReceiptLongIcon", colorClass: "MuiChip-colorInfo" },
      { icon: "SwapHorizIcon", colorClass: "MuiChip-colorWarning" },
      { icon: "CardGiftcardIcon", colorClass: "MuiChip-colorSecondary" },
    ];
    const items = within(list).getAllByRole("listitem");
    for (const [index, item] of items.entries()) {
      const { icon, colorClass } = expected[index]!;
      await expect(within(item).getByTestId(icon)).toBeInTheDocument();
      await expect(item.firstElementChild).toHaveClass(colorClass);
    }
  },
};

export const PaymentWithoutMethodShowsNoChip: Story = {
  args: {
    payments: [{ method: null, amount: 5 }, { method: "card", amount: 20.98 }],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole("list", { name: "Paiements" });
    await expect(chipTexts(list)).toEqual([chipText("Carte bancaire", 20.98)]);
  },
};

export const NoPayments: Story = {
  args: {
    payments: [],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Aucun paiement")).toBeInTheDocument();
    await expect(canvas.queryByRole("list")).not.toBeInTheDocument();
  },
};
