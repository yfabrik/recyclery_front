import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { mockCategories } from "../../stories/fixtures";
import {
  formatCurrency,
  getCartTotal,
  getCartTotalWithGlobalPromotion,
  roundCurrency,
} from "../../services/cartService";
import { buildUpdateTransactionBody } from "../../services/mapper/cart";
import axiosInstance from "../../services/api/axios";
import type { CartFormOutput } from "../../services/schema/cart";
import {
  buildCartForm,
  fractionalGlobalPromo10Form,
  fractionalGlobalPromoCart,
  globalPromo33Form,
  makeSellTransaction,
  multiPayForm,
} from "../../stories/fixtures/posCart";
import {
  matchFormattedCurrency,
  normalizeMoneyText,
} from "../../stories/matchCurrency";
import { TransactionDetailsDialog } from "./TransactionDetailsDialog";

type HarnessProps = {
  form: CartFormOutput;
  underpay?: boolean;
  /** Defaults to true (the edit dialog); false shows the read-only details. */
  editable?: boolean;
  onSubmit?: (data: CartFormOutput) => void;
};

type SubmitSpy = ReturnType<typeof fn>;

const SUBMIT_SPY_KEY = "__posEditSubmitSpy";

const getSubmitSpy = () =>
  (globalThis as unknown as Record<string, SubmitSpy | undefined>)[SUBMIT_SPY_KEY];

const setSubmitSpy = (spy: SubmitSpy) => {
  (globalThis as unknown as Record<string, SubmitSpy | undefined>)[SUBMIT_SPY_KEY] =
    spy;
};

/** Dialog portals to document.body — locate portal there, then scope to dialog. */
const dialogScreen = (canvasElement: HTMLElement) => {
  const body = within(canvasElement.ownerDocument.body);
  return within(body.getByRole("dialog"));
};

function DialogHarness({
  form,
  underpay = false,
  editable = true,
  onSubmit,
}: HarnessProps) {
  const transaction = useMemo(() => {
    const formValues = underpay
      ? {
          ...form,
          payment_splits: [{ method: "cash" as const, amount: 1 }],
        }
      : form;
    const tx = makeSellTransaction(formValues);
    if (underpay) {
      tx.total_amount = roundCurrency(
        getCartTotalWithGlobalPromotion(form.cart, form.global_promotion),
      );
      tx.payment_amount = 1;
      tx.payments = [
        {
          id: 1,
          method: "cash",
          amount: 1,
          metadata: null,
          sales_transaction_id: tx.id,
          gift_card_id: null,
          createdAt: tx.createdAt,
          updatedAt: tx.updatedAt,
        },
      ];
    }
    return tx;
  }, [form, underpay]);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: false } },
      }),
  );

  // Seed details so Enregistrer is enabled immediately.
  queryClient.setQueryData(["transactionDetails", transaction.id], transaction);

  useEffect(() => {
    const originalGet = axiosInstance.get.bind(axiosInstance);
    axiosInstance.get = ((url: string, config?: unknown) => {
      if (url === `/api/sales-transactions/${transaction.id}`) {
        return Promise.resolve({
          data: { success: true, data: transaction },
        } as never);
      }
      if (url === `/api/sales-transactions/${transaction.id}/refunds`) {
        return Promise.resolve({
          data: { success: true, data: { refunds: [] } },
        } as never);
      }
      return originalGet(url, config as never);
    }) as typeof axiosInstance.get;

    return () => {
      axiosInstance.get = originalGet;
    };
  }, [transaction]);

  return (
    <QueryClientProvider client={queryClient}>
      <TransactionDetailsDialog
        open
        onClose={() => undefined}
        transaction={transaction}
        categories={mockCategories}
        editable={editable}
        onSubmit={onSubmit}
      />
    </QueryClientProvider>
  );
}

const meta = {
  title: "POS/TransactionDetailsDialog",
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta;

export default meta;

type Story = StoryObj;

const expectDueAmount = (
  screen: ReturnType<typeof within>,
  amount: number,
) => {
  const dueLabel = screen.getByText("Total à payer");
  const row = dueLabel.parentElement;
  expect(row).toBeTruthy();
  expect(normalizeMoneyText(row!.textContent ?? "")).toContain(
    normalizeMoneyText(formatCurrency(amount)),
  );
};

export const EditShowsGlobalPromoTotals: Story = {
  render: () => {
    const onSubmit = fn((data: CartFormOutput) => data).mockName("onSubmit");
    return <DialogHarness form={globalPromo33Form} onSubmit={onSubmit} />;
  },
  play: async ({ canvasElement }) => {
    const screen = await waitFor(() => dialogScreen(canvasElement));
    await waitFor(() =>
      expect(screen.getByText(/Modifier la Transaction #/)).toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        screen.getByText(/Promotion globale \(33%\)/),
      ).toBeInTheDocument(),
    );
    const due = roundCurrency(
      getCartTotalWithGlobalPromotion(
        globalPromo33Form.cart,
        globalPromo33Form.global_promotion,
      ),
    );
    const subtotal = roundCurrency(getCartTotal(globalPromo33Form.cart));
    expectDueAmount(screen, due);
    await expect(
      screen.getAllByText(matchFormattedCurrency(subtotal)).length,
    ).toBeGreaterThan(0);
  },
};

export const EditChangePromoUpdatesDue: Story = {
  render: () => {
    const onSubmit = fn((data: CartFormOutput) => data).mockName("onSubmit");
    return <DialogHarness form={globalPromo33Form} onSubmit={onSubmit} />;
  },
  play: async ({ canvasElement }) => {
    const screen = await waitFor(() => dialogScreen(canvasElement));
    await waitFor(() =>
      expect(
        screen.getByText(/Promotion globale \(33%\)/),
      ).toBeInTheDocument(),
    );

    const promoValue = screen.getByLabelText(/^Valeur$/i);
    await userEvent.clear(promoValue);
    await userEvent.type(promoValue, "10");

    const expectedDue = roundCurrency(
      getCartTotalWithGlobalPromotion(globalPromo33Form.cart, {
        type: "percent",
        value: 10,
      }),
    );

    await waitFor(() =>
      expect(
        screen.getByText(/Promotion globale \(10%\)/),
      ).toBeInTheDocument(),
    );
    await waitFor(() => {
      expectDueAmount(screen, expectedDue);
    });
  },
};

export const EditSaveSuccess: Story = {
  render: () => {
    const onSubmit = fn((data: CartFormOutput) => data).mockName("onSubmit");
    setSubmitSpy(onSubmit);
    return (
      <DialogHarness
        form={globalPromo33Form}
        onSubmit={onSubmit as (data: CartFormOutput) => void}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const screen = await waitFor(() => dialogScreen(canvasElement));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /Enregistrer/i }),
      ).toBeEnabled(),
    );
    await userEvent.click(
      screen.getByRole("button", { name: /Enregistrer/i }),
    );

    const onSubmit = getSubmitSpy()!;
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    const payload = onSubmit.mock.calls[0]?.[0] as CartFormOutput;
    const mapped = buildUpdateTransactionBody(payload, 101);
    expect(mapped.global_promotion).toBe(33);
    expect(mapped.total_amount).toBe(4.02);
  },
};

export const EditUnderpayDoesNotSubmit: Story = {
  render: () => {
    const onSubmit = fn((data: CartFormOutput) => data).mockName("onSubmit");
    setSubmitSpy(onSubmit);
    return (
      <DialogHarness
        form={globalPromo33Form}
        underpay
        onSubmit={onSubmit as (data: CartFormOutput) => void}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const screen = await waitFor(() => dialogScreen(canvasElement));
    const save = await waitFor(() =>
      screen.getByRole("button", { name: /Enregistrer/i }),
    );
    await expect(save).toBeEnabled();
    await userEvent.click(save);

    await new Promise((r) => setTimeout(r, 300));
    expect(getSubmitSpy()).not.toHaveBeenCalled();
  },
};

export const FractionalGlobalPromoTotals: Story = {
  render: () => {
    const onSubmit = fn((data: CartFormOutput) => data).mockName("onSubmit");
    return (
      <DialogHarness form={fractionalGlobalPromo10Form} onSubmit={onSubmit} />
    );
  },
  play: async ({ canvasElement }) => {
    const screen = await waitFor(() => dialogScreen(canvasElement));
    const due = roundCurrency(
      getCartTotalWithGlobalPromotion(
        fractionalGlobalPromo10Form.cart,
        fractionalGlobalPromo10Form.global_promotion,
      ),
    );
    await waitFor(() =>
      expect(
        screen.getByText(/Promotion globale \(10%\)/),
      ).toBeInTheDocument(),
    );
    expectDueAmount(screen, due);
  },
};

/** 20,98 € due: 15,00 € of Store credit, the rest by card. */
const storeCreditPartPayForm = buildCartForm(fractionalGlobalPromoCart, {
  global_promotion: { type: "percent", value: 10 },
  payment_splits: [
    { method: "giftcard", amount: 15 },
    { method: "card", amount: 5.98 },
  ],
});

const chipText = (label: string, amount: number) =>
  normalizeMoneyText(`${label} · ${formatCurrency(amount)}`);

/** The Payment chips of the dialog, in order, as normalized text. */
const paymentChips = (screen: ReturnType<typeof within>) =>
  within(screen.getByRole("list", { name: "Paiements" })).getAllByRole(
    "listitem",
  );

const chipTexts = (chips: HTMLElement[]) =>
  chips.map((chip) => normalizeMoneyText(chip.textContent ?? ""));

export const ReadOnlyCashAndCardShowsChips: Story = {
  render: () => <DialogHarness form={multiPayForm} editable={false} />,
  play: async ({ canvasElement }) => {
    const screen = await waitFor(() => dialogScreen(canvasElement));
    await waitFor(() =>
      expect(
        screen.getByText(/Détails de la Transaction #/),
      ).toBeInTheDocument(),
    );

    const chips = await waitFor(() => paymentChips(screen));
    await expect(chipTexts(chips)).toEqual([
      chipText("Espèces", 10),
      chipText("Carte bancaire", 5),
    ]);
    await expect(
      within(chips[0]!).getByTestId("PaymentsIcon"),
    ).toBeInTheDocument();
    await expect(
      within(chips[1]!).getByTestId("CreditCardIcon"),
    ).toBeInTheDocument();

    // No form fields for the Payments.
    await expect(
      screen.queryByLabelText(/Mode de paiement/i),
    ).not.toBeInTheDocument();
    await expect(screen.queryByLabelText(/Montant/i)).not.toBeInTheDocument();

    // The rest of the panel stays as today, disabled.
    await expect(screen.getByLabelText(/^Valeur$/i)).toBeDisabled();
    await expect(screen.getByLabelText(/Code Postal/i)).toBeDisabled();
    await expect(screen.getByText(/Total payé/)).toBeInTheDocument();
    await expect(
      screen.queryByRole("button", { name: /Enregistrer/i }),
    ).not.toBeInTheDocument();
  },
};

export const ReadOnlyStoreCreditShowsAvoirChip: Story = {
  render: () => (
    <DialogHarness form={storeCreditPartPayForm} editable={false} />
  ),
  play: async ({ canvasElement }) => {
    const screen = await waitFor(() => dialogScreen(canvasElement));
    const chips = await waitFor(() => paymentChips(screen));
    await expect(chipTexts(chips)).toEqual([
      chipText("Avoir", 15),
      chipText("Carte bancaire", 5.98),
    ]);
    await expect(
      within(chips[0]!).getByTestId("CardGiftcardIcon"),
    ).toBeInTheDocument();
    await expect(chips[0]!.firstElementChild).toHaveClass(
      "MuiChip-colorSecondary",
    );
    // The gift-card row's "Avoir: <code> - <balance>" chip is gone.
    await expect(screen.queryByText(/Avoir:/)).not.toBeInTheDocument();
  },
};

export const EditShowsEditablePaymentRows: Story = {
  render: () => {
    const onSubmit = fn((data: CartFormOutput) => data).mockName("onSubmit");
    return <DialogHarness form={multiPayForm} onSubmit={onSubmit} />;
  },
  play: async ({ canvasElement }) => {
    const screen = await waitFor(() => dialogScreen(canvasElement));
    await waitFor(() =>
      expect(screen.getByText(/Modifier la Transaction #/)).toBeInTheDocument(),
    );
    const amounts = await waitFor(() => {
      const fields = screen.getAllByLabelText(/Montant/i);
      expect(fields).toHaveLength(2);
      return fields;
    });
    for (const amount of amounts) {
      await expect(amount).toBeEnabled();
    }
    await expect(
      screen.queryByRole("list", { name: "Paiements" }),
    ).not.toBeInTheDocument();
  },
};

/** Saved Payments keep their mode; a Payment added in the dialog starts empty, like at the till. */
export const EditAddedPaymentNeedsMode: Story = {
  render: () => {
    const onSubmit = fn((data: CartFormOutput) => data).mockName("onSubmit");
    setSubmitSpy(onSubmit);
    return (
      <DialogHarness
        form={multiPayForm}
        onSubmit={onSubmit as (data: CartFormOutput) => void}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const screen = await waitFor(() => dialogScreen(canvasElement));
    const row = (position: number) =>
      within(screen.getByRole("group", { name: `Paiement ${position}` }));
    const isPressed = (position: number, name: string) =>
      row(position).getByRole("button", { name }).getAttribute("aria-pressed");

    await waitFor(() => expect(isPressed(1, "Espèces")).toBe("true"));
    await expect(isPressed(2, "Carte bancaire")).toBe("true");

    await userEvent.click(screen.getByRole("button", { name: "+ paiement" }));
    for (const name of ["Espèces", "Carte bancaire", "Chèque", "Virement"]) {
      await expect(isPressed(3, name)).toBe("false");
    }
    const amount = row(3).getByLabelText(/Montant/i);
    await expect(amount).toHaveValue(null);
    await userEvent.type(amount, "2");

    const save = screen.getByRole("button", { name: /Enregistrer/i });
    await userEvent.click(save);
    await waitFor(() =>
      expect(
        row(3).getByText("Choisissez le mode de paiement"),
      ).toBeInTheDocument(),
    );
    expect(getSubmitSpy()).not.toHaveBeenCalled();

    await userEvent.click(row(3).getByRole("button", { name: "Chèque" }));
    await userEvent.click(save);
    const onSubmit = getSubmitSpy()!;
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0]?.[0] as CartFormOutput;
    expect(buildUpdateTransactionBody(payload, 101).payments).toEqual([
      { method: "cash", amount: 10, gift_card_code: undefined },
      { method: "card", amount: 5, gift_card_code: undefined },
      { method: "check", amount: 2, gift_card_code: undefined },
    ]);
  },
};
