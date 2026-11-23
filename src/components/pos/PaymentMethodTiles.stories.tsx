import type { Meta, StoryObj } from "@storybook/react-vite";
import { FormProvider, useForm } from "react-hook-form";
import { expect, userEvent, within } from "storybook/test";
import {
  emptyPaymentSplit,
  type CartFormOutput,
  type CartFormValues,
} from "../../services/schema/cart";
import { fractionalGlobalPromo10Form } from "../../stories/fixtures/posCart";
import { PaymentMethodTiles } from "./PaymentMethodTiles";

function TilesHarness() {
  const form = useForm<CartFormValues, unknown, CartFormOutput>({
    defaultValues: {
      ...fractionalGlobalPromo10Form,
      payment_splits: [emptyPaymentSplit()],
    },
  });
  return (
    <FormProvider {...form}>
      <PaymentMethodTiles index={0} />
    </FormProvider>
  );
}

const meta = {
  title: "POS/PaymentMethodTiles",
  component: PaymentMethodTiles,
  tags: ["autodocs"],
  render: () => <TilesHarness />,
} satisfies Meta<typeof PaymentMethodTiles>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Dashed while no mode is chosen; one tile at a time, filled in its colour. */
export const NoModeYetThenPicked: Story = {
  args: { index: 0 },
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
