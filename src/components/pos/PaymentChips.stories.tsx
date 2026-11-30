import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import {
  getPaymentChips,
  paymentChipText,
  paymentChipTexts,
} from "../../stories/paymentChips";
import { PaymentChips } from "./PaymentChips";

const meta = {
  title: "POS/PaymentChips",
  component: PaymentChips,
  tags: ["autodocs"],
} satisfies Meta<typeof PaymentChips>;

export default meta;

type Story = StoryObj<typeof meta>;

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
    const chips = getPaymentChips(within(canvasElement));
    await expect(paymentChipTexts(chips)).toEqual([
      paymentChipText("Espèces", 10),
      paymentChipText("Carte bancaire", 20.98),
      paymentChipText("Chèque", 5),
      paymentChipText("Virement", 7.5),
      paymentChipText("Avoir", 15),
    ]);

    // Icon and colour come from PAYMENT_METHODS, in the order of the Payments. The icons are
    // decorative (aria-hidden, no accessible name), so only their test id can find them.
    const expected = [
      { icon: "PaymentsIcon", colorClass: "MuiChip-colorSuccess" },
      { icon: "CreditCardIcon", colorClass: "MuiChip-colorPrimary" },
      { icon: "ReceiptLongIcon", colorClass: "MuiChip-colorInfo" },
      { icon: "SwapHorizIcon", colorClass: "MuiChip-colorWarning" },
      { icon: "CardGiftcardIcon", colorClass: "MuiChip-colorSecondary" },
    ];
    for (const [index, item] of chips.entries()) {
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
    const chips = getPaymentChips(within(canvasElement));
    await expect(paymentChipTexts(chips)).toEqual([
      paymentChipText("Carte bancaire", 20.98),
    ]);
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
