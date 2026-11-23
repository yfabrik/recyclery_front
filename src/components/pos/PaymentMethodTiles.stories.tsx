import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  cartFormSchema,
  emptyPaymentSplit,
  type CartFormOutput,
  type CartFormValues,
  type PaymentSplitValues,
} from "../../services/schema/cart";
import { fractionalGlobalPromo10Form } from "../../stories/fixtures/posCart";
import { PaymentMethodTiles } from "./PaymentMethodTiles";

type TilesHarnessProps = ComponentProps<typeof PaymentMethodTiles> & {
  /** The Payment the tiles pick the mode of; a new one (no mode, no amount) by default. */
  payment?: PaymentSplitValues;
};

/**
 * A 20,98 € Sale validated by the cart schema, the story's Payment at `index`. "Enregistrer"
 * submits it, as the transaction edit dialog does.
 */
function TilesHarness({ index, payment = emptyPaymentSplit() }: TilesHarnessProps) {
  const form = useForm<CartFormValues, unknown, CartFormOutput>({
    defaultValues: {
      ...fractionalGlobalPromo10Form,
      payment_splits: [
        ...Array.from({ length: index }, emptyPaymentSplit),
        payment,
      ],
    },
    resolver: zodResolver(cartFormSchema),
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(() => undefined)}>
        <PaymentMethodTiles index={index} />
        <Button type="submit" sx={{ mt: 1 }}>
          Enregistrer
        </Button>
      </form>
    </FormProvider>
  );
}

const meta = {
  title: "POS/PaymentMethodTiles",
  component: PaymentMethodTiles,
  tags: ["autodocs"],
  args: { index: 0 },
  // Remount when the Payment changes: the form reads its default values once.
  render: (args) => <TilesHarness key={JSON.stringify(args)} {...args} />,
} satisfies Meta<TilesHarnessProps>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Dashed while no mode is chosen; one tile at a time, filled in its colour. */
export const NoModeYetThenPicked: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tiles = within(
      canvas.getByRole("group", { name: "Mode de paiement" }),
    ).getAllByRole("button");
    const tile = (name: string) => canvas.getByRole("button", { name });

    for (const each of tiles) {
      await expect(each).toHaveAttribute("aria-pressed", "false");
      await expect(getComputedStyle(each).borderStyle).toBe("dashed");
    }

    await userEvent.click(tile("Virement"));
    await expect(tile("Virement")).toHaveAttribute("aria-pressed", "true");
    await expect(tile("Virement")).toHaveClass("MuiButton-containedWarning");
    await expect(getComputedStyle(tile("Espèces")).borderStyle).toBe("solid");

    await userEvent.click(tile("Chèque"));
    await expect(tile("Chèque")).toHaveAttribute("aria-pressed", "true");
    await expect(tile("Virement")).toHaveAttribute("aria-pressed", "false");
  },
};

/**
 * A Payment with an amount but no mode is refused: the tiles say why, and the message goes as
 * soon as a mode is picked.
 */
export const AmountWithoutModeIsRefused: Story = {
  args: { payment: { method: null, amount: 20.98 } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tiles = canvas.getByRole("group", { name: "Mode de paiement" });
    await expect(tiles).not.toHaveAccessibleDescription();

    await userEvent.click(canvas.getByRole("button", { name: "Enregistrer" }));
    await expect(
      await canvas.findByText("Choisissez le mode de paiement"),
    ).toBeInTheDocument();
    await expect(tiles).toHaveAccessibleDescription(
      "Choisissez le mode de paiement",
    );

    await userEvent.click(canvas.getByRole("button", { name: "Carte bancaire" }));
    await expect(
      canvas.getByRole("button", { name: "Carte bancaire" }),
    ).toHaveAttribute("aria-pressed", "true");
    await waitFor(() =>
      expect(
        canvas.queryByText("Choisissez le mode de paiement"),
      ).not.toBeInTheDocument(),
    );
    await expect(tiles).not.toHaveAccessibleDescription();
  },
};
