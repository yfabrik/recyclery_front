import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { readBreakdownCard } from "../../stories/breakdownCard";
import { BreakdownCard } from "./BreakdownCard";
import { paymentMethodBreakdown, transactionTypeBreakdown } from "./historyBreakdown";

const meta = {
  title: "POS/BreakdownCard",
  component: BreakdownCard,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Breaks the listed transactions down by one key (payment method, transaction type): the total count and net amount in the header, then one `label · count · amount` row per key, in the server's order. Refunds are negative.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 480 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BreakdownCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PaymentMethods: Story = {
  args: {
    title: "Moyens de paiement",
    rows: paymentMethodBreakdown([
      { key: "card", count: 3, amount: 120 },
      { key: "mixed", count: 2, amount: 80.5 },
      { key: "cash", count: 2, amount: -4 },
    ]),
  },
  play: async ({ canvasElement }) => {
    const card = readBreakdownCard(canvasElement, "Moyens de paiement");
    expect(card.total).toBe("7 transactions · 196,50 €");
    // A method's amount is net of its Refunds, so it can be negative.
    expect(card.rows).toEqual([
      "Carte bancaire · 3 · 120,00 €",
      "Mixte · 2 · 80,50 €",
      "Espèces · 2 · −4,00 €",
    ]);
  },
};

export const TransactionTypesWithRefund: Story = {
  args: {
    title: "Types de transaction",
    rows: transactionTypeBreakdown([
      { key: "sell", count: 5, amount: 200.5 },
      { key: "refund", count: 1, amount: -12 },
    ]),
  },
  play: async ({ canvasElement }) => {
    const card = readBreakdownCard(canvasElement, "Types de transaction");
    expect(card.total).toBe("6 transactions · 188,50 €");
    expect(card.rows).toEqual([
      "Vente · 5 · 200,50 €",
      "Remboursement · 1 · −12,00 €",
    ]);
  },
};

export const Empty: Story = {
  args: { title: "Moyens de paiement", rows: [] },
  play: async ({ canvasElement }) => {
    const card = readBreakdownCard(canvasElement, "Moyens de paiement");
    expect(within(card.card).getByText("Aucune transaction")).toBeInTheDocument();
    expect(card.total).toBeNull();
    expect(card.rows).toEqual([]);
  },
};

export const Loading: Story = {
  args: { title: "Moyens de paiement", rows: [], loading: true },
  play: async ({ canvasElement }) => {
    const card = readBreakdownCard(canvasElement, "Moyens de paiement");
    expect(card.card).toHaveAttribute("aria-busy", "true");
    expect(within(card.card).queryByText("Aucune transaction")).toBeNull();
    expect(card.total).toBeNull();
    expect(card.rows).toEqual([]);
  },
};

export const LoadError: Story = {
  args: {
    title: "Types de transaction",
    rows: [],
    error: "Erreur lors du chargement.",
  },
  play: async ({ canvasElement }) => {
    const card = readBreakdownCard(canvasElement, "Types de transaction");
    expect(within(card.card).getByText("Erreur lors du chargement.")).toBeInTheDocument();
    expect(within(card.card).queryByText("Aucune transaction")).toBeNull();
  },
};
