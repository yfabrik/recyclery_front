import { Grid } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { FormProvider, useFieldArray, useForm } from "react-hook-form";
import { expect, userEvent, within } from "storybook/test";
import {
  emptyPaymentSplit,
  type CartFormOutput,
  type CartFormValues,
} from "../../services/schema/cart";
import { fractionalGlobalPromo10Form } from "../../stories/fixtures/posCart";
import { matchFormattedCurrency } from "../../stories/matchCurrency";
import {
  getPaymentChips,
  paymentChipText,
  paymentChipTexts,
} from "../../stories/paymentChips";
import { PaymentRows } from "./PaymentRows";

type RowsHarnessProps = {
  /** The Payments the form starts with. */
  payments: CartFormValues["payment_splits"];
  readOnly?: boolean;
};

/** The Payments of a 20,98 € Sale, with the field-array handles the payment panel passes down. */
function RowsHarness({ payments, readOnly }: RowsHarnessProps) {
  const form = useForm<CartFormValues, unknown, CartFormOutput>({
    defaultValues: { ...fractionalGlobalPromo10Form, payment_splits: payments },
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "payment_splits",
  });
  return (
    <FormProvider {...form}>
      <Grid container spacing={2}>
        <PaymentRows
          paymentFields={fields}
          appendPayment={append}
          removePayment={remove}
          readOnly={readOnly}
        />
      </Grid>
    </FormProvider>
  );
}

const meta = {
  title: "POS/PaymentRows",
  tags: ["autodocs"],
  args: { payments: [emptyPaymentSplit()] },
  // Remount when the Payments change: the form reads its default values once.
  render: (args) => <RowsHarness key={JSON.stringify(args)} {...args} />,
} satisfies Meta<RowsHarnessProps>;

export default meta;

type Story = StoryObj<typeof meta>;

const TILE_LABELS = ["Espèces", "Carte bancaire", "Chèque", "Virement"];

type Canvas = ReturnType<typeof within>;

const paymentRow = (canvas: Canvas, position: number) =>
  within(canvas.getByRole("group", { name: `Paiement ${position}` }));

const pressedTiles = (row: Canvas) =>
  TILE_LABELS.filter(
    (label) =>
      row.getByRole("button", { name: label }).getAttribute("aria-pressed") ===
      "true",
  );

/** A new Payment: four dashed tiles, none chosen, no amount; it is the only one, so no remove button. */
export const UntouchedPayment: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = paymentRow(canvas, 1);

    await expect(canvas.getByText("Paiements")).toBeInTheDocument();
    const tiles = within(
      row.getByRole("group", { name: "Mode de paiement" }),
    ).getAllByRole("button");
    await expect(tiles.map((tile) => tile.textContent)).toEqual(TILE_LABELS);
    for (const tile of tiles) {
      await expect(tile).toHaveAttribute("aria-pressed", "false");
      await expect(getComputedStyle(tile).borderStyle).toBe("dashed");
    }
    await expect(row.getByLabelText(/Montant/i)).toHaveValue(null);
    await expect(
      row.queryByRole("button", { name: "Retirer le paiement 1" }),
    ).not.toBeInTheDocument();
  },
};

/** An amount with no mode: the heading asks for it until a tile is picked. */
export const AmountWithoutModeAsksForIt: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = paymentRow(canvas, 1);

    await userEvent.type(row.getByLabelText(/Montant/i), "20.98");
    await expect(
      canvas.getByText("Choisissez le mode de paiement du client"),
    ).toBeInTheDocument();

    await userEvent.click(row.getByRole("button", { name: "Chèque" }));
    await expect(canvas.getByText("Paiements")).toBeInTheDocument();
    await expect(
      canvas.queryByText("Choisissez le mode de paiement du client"),
    ).not.toBeInTheDocument();
  },
};

/** A scanned gift card: its Store credit chip replaces the tiles, its amount is locked, it can be removed. */
export const GiftCardRowShowsChip: Story = {
  args: {
    payments: [
      { method: "cash", amount: 5.98 },
      {
        method: "giftcard",
        amount: 15,
        gift_card_barcode: "GC-0042",
        gift_card_id: 42,
        gift_card_current_value: 50,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const giftCardRow = paymentRow(canvas, 2);

    await expect(
      giftCardRow.getByText(matchFormattedCurrency(50, "Avoir: GC-0042 - ")),
    ).toBeInTheDocument();
    await expect(
      giftCardRow.queryByRole("group", { name: "Mode de paiement" }),
    ).not.toBeInTheDocument();
    await expect(giftCardRow.getByLabelText(/Montant/i)).toBeDisabled();
    await expect(giftCardRow.getByLabelText(/Montant/i)).toHaveValue(15);

    await userEvent.click(
      giftCardRow.getByRole("button", { name: "Retirer le paiement 2" }),
    );
    await expect(
      canvas.queryByRole("group", { name: "Paiement 2" }),
    ).not.toBeInTheDocument();
    await expect(pressedTiles(paymentRow(canvas, 1))).toEqual(["Espèces"]);
  },
};

/** Espèces + Carte bancaire: one row each; "Ajouter un paiement" adds a new, empty one; a row can be removed. */
export const SeveralPayments: Story = {
  args: {
    payments: [
      { method: "cash", amount: 10 },
      { method: "card", amount: 10.98 },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(pressedTiles(paymentRow(canvas, 1))).toEqual(["Espèces"]);
    await expect(paymentRow(canvas, 1).getByLabelText(/Montant/i)).toHaveValue(10);
    await expect(pressedTiles(paymentRow(canvas, 2))).toEqual(["Carte bancaire"]);
    await expect(paymentRow(canvas, 2).getByLabelText(/Montant/i)).toHaveValue(10.98);

    await userEvent.click(canvas.getByRole("button", { name: "Ajouter un paiement" }));
    const third = paymentRow(canvas, 3);
    await expect(pressedTiles(third)).toEqual([]);
    await expect(third.getByLabelText(/Montant/i)).toHaveValue(null);
    // An empty Payment needs no mode: the heading does not ask for one.
    await expect(canvas.getByText("Paiements")).toBeInTheDocument();

    await userEvent.click(
      canvas.getByRole("button", { name: "Retirer le paiement 1" }),
    );
    await expect(pressedTiles(paymentRow(canvas, 1))).toEqual(["Carte bancaire"]);
    await expect(
      canvas.queryByRole("group", { name: "Paiement 3" }),
    ).not.toBeInTheDocument();

    // Back to one Payment: the remove button goes away.
    await userEvent.click(
      canvas.getByRole("button", { name: "Retirer le paiement 2" }),
    );
    await expect(
      canvas.queryByRole("button", { name: /Retirer le paiement/ }),
    ).not.toBeInTheDocument();
  },
};

/** Read-only (transaction details): one chip per Payment, no tiles, amounts or "Ajouter un paiement". */
export const ReadOnlyShowsChips: Story = {
  args: {
    readOnly: true,
    payments: [
      { method: "cash", amount: 10 },
      { method: "card", amount: 10.98 },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(paymentChipTexts(getPaymentChips(canvas))).toEqual([
      paymentChipText("Espèces", 10),
      paymentChipText("Carte bancaire", 10.98),
    ]);
    await expect(
      canvas.queryByRole("group", { name: "Mode de paiement" }),
    ).not.toBeInTheDocument();
    await expect(canvas.queryByLabelText(/Montant/i)).not.toBeInTheDocument();
    await expect(
      canvas.queryByRole("button", { name: "Ajouter un paiement" }),
    ).not.toBeInTheDocument();
  },
};
