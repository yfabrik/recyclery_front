import { zodResolver } from "@hookform/resolvers/zod";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { FormProvider, useFieldArray, useForm } from "react-hook-form";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import {
  cartFormSchema,
  emptyPaymentSplit,
  type CartFormOutput,
  type CartFormValues,
} from "../../services/schema/cart";
import {
  formatCurrency,
  getCartTotal,
  getCartTotalWithGlobalPromotion,
  roundCurrency,
} from "../../services/cartService";
import type { CashSession } from "../../interfaces/Models";
import { usePointOfSale } from "../../hooks/usePointOfSale";
import { installFakeServer, ok, restoreAxios } from "../../stories/fakeAxios";
import {
  clearPosCartDraft,
  writePosCartDraft,
} from "../../utils/posCartStorage";
import { buildTransactionBody } from "../../services/mapper/cart";
import {
  buildCartForm,
  floatThreeLinesCart,
  fractionalGlobalPromo10Form,
  fractionalGlobalPromoCart,
  globalPromoCart,
  makeSellTransaction,
  multiPayForm,
} from "../../stories/fixtures/posCart";
import { normalizeMoneyText } from "../../stories/matchCurrency";
import { PaymentPanel } from "./PaymentPanel";

type HarnessProps = {
  defaults: CartFormValues;
  onSubmit?: (data: CartFormOutput) => void;
};

type SubmitSpy = ReturnType<typeof fn>;

const SUBMIT_SPY_KEY = "__posPaymentSubmitSpy";

const getSubmitSpy = () =>
  (globalThis as unknown as Record<string, SubmitSpy | undefined>)[SUBMIT_SPY_KEY];

const setSubmitSpy = (spy: SubmitSpy) => {
  (globalThis as unknown as Record<string, SubmitSpy | undefined>)[SUBMIT_SPY_KEY] =
    spy;
};

const createSubmitSpy = () => {
  const onSubmit = fn((data: CartFormOutput) => data).mockName("onSubmit");
  setSubmitSpy(onSubmit);
  return onSubmit as (data: CartFormOutput) => void;
};

/** The till's form: validated by the cart schema, like `useCheckoutFormCore`. */
function PaymentPanelHarness({ defaults, onSubmit }: HarnessProps) {
  const form = useForm<CartFormValues, unknown, CartFormOutput>({
    defaultValues: defaults,
    resolver: zodResolver(cartFormSchema),
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "payment_splits",
  });
  const [giftCardScanInput, setGiftCardScanInput] = useState("");

  return (
    <FormProvider {...form}>
      <form
        onSubmit={form.handleSubmit((data) => {
          onSubmit?.(data);
        })}
      >
        <PaymentPanel
          paymentFields={fields}
          appendPayment={append}
          removePayment={remove}
          giftCardScanInput={giftCardScanInput}
          setGiftCardScanInput={setGiftCardScanInput}
          onScanGiftCard={() => undefined}
        />
      </form>
    </FormProvider>
  );
}

const meta = {
  title: "POS/PaymentPanel",
  tags: ["autodocs"],
} satisfies Meta;

export default meta;

type Story = StoryObj;

/** 7,77 € × 3 with 10 % off. */
const DUE_20_98 = roundCurrency(
  getCartTotalWithGlobalPromotion(
    fractionalGlobalPromo10Form.cart,
    fractionalGlobalPromo10Form.global_promotion,
  ),
);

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

const typeAmount = async (row: Canvas, amount: string) => {
  const field = row.getByLabelText(/Montant/i);
  await userEvent.clear(field);
  await userEvent.type(field, amount);
  await expect(field).toHaveValue(Number(amount));
};

const submittedPayload = () =>
  getSubmitSpy()!.mock.calls[0]?.[0] as CartFormOutput;

/** The till's submit button, whatever it reads. */
const submitButton = (canvas: Canvas) =>
  canvas.getByRole("button", {
    name: /^(Encaisser|Choisir un mode de paiement|Montant insuffisant)/,
  });

/** Waits until the submit button reads `label` (money spaces normalised) and is enabled or disabled. */
const expectSubmitButton = (
  canvas: Canvas,
  label: string,
  state: "enabled" | "disabled",
) =>
  waitFor(() => {
    const submit = submitButton(canvas);
    expect(normalizeMoneyText(submit.textContent ?? "")).toBe(
      normalizeMoneyText(label),
    );
    if (state === "enabled") expect(submit).toBeEnabled();
    else expect(submit).toBeDisabled();
    return submit;
  });

/** 1 € cash on 4,02 € (6 € with 33 % off): the button stays disabled until the Payments cover the total. */
export const UnderpayDisabled: Story = {
  render: () => (
    <PaymentPanelHarness
      defaults={buildCartForm(globalPromoCart, {
        global_promotion: { type: "percent", value: 33 },
        payment_splits: [{ method: "cash", amount: 1 }],
      })}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = paymentRow(canvas, 1);
    await expectSubmitButton(canvas, "Montant insuffisant", "disabled");

    await typeAmount(row, "4.01");
    await expectSubmitButton(canvas, "Montant insuffisant", "disabled");

    await typeAmount(row, "4.02");
    await expectSubmitButton(canvas, "Encaisser 4,02 € · Espèces", "enabled");
  },
};

/** Cash only: the button names Espèces and takes its green. */
export const ExactPayFloatEnabled: Story = {
  render: () => (
    <PaymentPanelHarness defaults={buildCartForm(floatThreeLinesCart)} />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const submit = await expectSubmitButton(
      canvas,
      "Encaisser 0,90 € · Espèces",
      "enabled",
    );
    await expect(submit).toHaveClass("MuiButton-colorSuccess");
  },
};

export const GlobalPromoExactPaySubmit: Story = {
  render: () => (
    <PaymentPanelHarness
      defaults={buildCartForm(fractionalGlobalPromoCart, {
        global_promotion: { type: "percent", value: 10 },
      })}
      onSubmit={createSubmitSpy()}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(DUE_20_98).toBe(20.98);

    const submit = canvas.getByRole("button", { name: /Encaisser/i });
    await expect(submit).toBeEnabled();
    await userEvent.click(submit);

    const onSubmit = getSubmitSpy()!;
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    const payload = submittedPayload();
    expect(payload.global_promotion).toEqual({ type: "percent", value: 10 });
    expect(
      roundCurrency(
        payload.payment_splits.reduce((sum, s) => sum + s.amount, 0),
      ),
    ).toBe(DUE_20_98);
  },
};

export const MultiPaymentMethodsEnabled: Story = {
  render: () => <PaymentPanelHarness defaults={multiPayForm} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const submit = await expectSubmitButton(
      canvas,
      "Encaisser 15,00 € · Espèces + Carte bancaire",
      "enabled",
    );
    await expect(submit).toHaveClass("MuiButton-colorPrimary");
    await expect(pressedTiles(paymentRow(canvas, 1))).toEqual(["Espèces"]);
    await expect(pressedTiles(paymentRow(canvas, 2))).toEqual([
      "Carte bancaire",
    ]);
  },
};

/** A card customer on an untouched till: nothing is pre-selected. */
export const CardCustomerPicksCarteBancaire: Story = {
  render: () => (
    <PaymentPanelHarness
      defaults={{
        ...fractionalGlobalPromo10Form,
        payment_splits: [emptyPaymentSplit()],
      }}
      onSubmit={createSubmitSpy()}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = paymentRow(canvas, 1);

    // Untouched: four tiles, none chosen, no amount: the Sale cannot be recorded.
    await expect(
      within(row.getByRole("group", { name: "Mode de paiement" }))
        .getAllByRole("button")
        .map((tile) => tile.textContent),
    ).toEqual(TILE_LABELS);
    await expect(pressedTiles(row)).toEqual([]);
    await expect(row.getByLabelText(/Montant/i)).toHaveValue(null);
    await expectSubmitButton(canvas, "Choisir un mode de paiement", "disabled");

    await userEvent.click(row.getByRole("button", { name: "Carte bancaire" }));
    await expectSubmitButton(canvas, "Montant insuffisant", "disabled");
    await typeAmount(row, "20.98");
    await expect(pressedTiles(row)).toEqual(["Carte bancaire"]);
    await expect(canvas.getByText("Paiements")).toBeInTheDocument();
    // The button reads back what will be recorded.
    const submit = await expectSubmitButton(
      canvas,
      "Encaisser 20,98 € · Carte bancaire",
      "enabled",
    );
    await expect(submit).toHaveClass("MuiButton-colorPrimary");

    await userEvent.click(submit);
    await waitFor(() => expect(getSubmitSpy()).toHaveBeenCalledTimes(1));
    const payload = submittedPayload();
    expect(payload.payment_splits).toEqual([
      { method: "card", amount: DUE_20_98 },
    ]);
    expect(buildTransactionBody(payload, 101).payments).toEqual([
      { method: "card", amount: DUE_20_98, gift_card_code: undefined },
    ]);
  },
};

/**
 * The cashier types the amount but forgets the Payment method: the button asks for it and stays
 * disabled, so the Sale cannot be recorded. (The schema's per-Payment refusal shows in the edit
 * dialog, whose save button is always enabled: see `EditAddedPaymentNeedsMode`.)
 */
export const AmountWithoutModeIsRefused: Story = {
  render: () => (
    <PaymentPanelHarness
      defaults={{
        ...fractionalGlobalPromo10Form,
        payment_splits: [emptyPaymentSplit()],
      }}
      onSubmit={createSubmitSpy()}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = paymentRow(canvas, 1);

    await typeAmount(row, "20.98");
    await expect(
      canvas.getByText("Choisissez le mode de paiement du client"),
    ).toBeInTheDocument();
    await expectSubmitButton(canvas, "Choisir un mode de paiement", "disabled");

    // Picking the mode names it on the button, in its colour.
    await userEvent.click(row.getByRole("button", { name: "Espèces" }));
    await expect(canvas.getByText("Paiements")).toBeInTheDocument();
    const submit = await expectSubmitButton(
      canvas,
      "Encaisser 20,98 € · Espèces",
      "enabled",
    );
    await expect(submit).toHaveClass("MuiButton-colorSuccess");

    await userEvent.click(submit);
    await waitFor(() => expect(getSubmitSpy()).toHaveBeenCalledTimes(1));
    expect(submittedPayload().payment_splits).toEqual([
      { method: "cash", amount: DUE_20_98 },
    ]);
  },
};

/** 10 € cash + 5 € card, each mode picked by tile; a stray "+ paiement" left empty does not block. */
export const CashAndCardPickedByTile: Story = {
  render: () => (
    <PaymentPanelHarness
      defaults={{ ...multiPayForm, payment_splits: [emptyPaymentSplit()] }}
      onSubmit={createSubmitSpy()}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const addPayment = canvas.getByRole("button", { name: "+ paiement" });

    const first = paymentRow(canvas, 1);
    await userEvent.click(first.getByRole("button", { name: "Espèces" }));
    await typeAmount(first, "10");
    await expectSubmitButton(canvas, "Montant insuffisant", "disabled");

    await userEvent.click(addPayment);
    const second = paymentRow(canvas, 2);
    // A Payment added with "+ paiement" starts with no mode and no amount. With no amount it
    // needs no mode: the button still reads the shortfall, not "Choisir un mode de paiement".
    await expect(pressedTiles(second)).toEqual([]);
    await expect(second.getByLabelText(/Montant/i)).toHaveValue(null);
    await expectSubmitButton(canvas, "Montant insuffisant", "disabled");
    await userEvent.click(second.getByRole("button", { name: "Carte bancaire" }));
    await typeAmount(second, "5");
    await expectSubmitButton(
      canvas,
      "Encaisser 15,00 € · Espèces + Carte bancaire",
      "enabled",
    );

    // The empty third Payment is not named.
    await userEvent.click(addPayment);
    await expect(pressedTiles(paymentRow(canvas, 3))).toEqual([]);
    const submit = await expectSubmitButton(
      canvas,
      "Encaisser 15,00 € · Espèces + Carte bancaire",
      "enabled",
    );

    await userEvent.click(submit);
    await waitFor(() => expect(getSubmitSpy()).toHaveBeenCalledTimes(1));
    const payload = submittedPayload();
    expect(payload.payment_splits).toEqual([
      { method: "cash", amount: 10 },
      { method: "card", amount: 5 },
      { method: null, amount: 0 },
    ]);
    expect(buildTransactionBody(payload, 101).payments).toEqual([
      { method: "cash", amount: 10, gift_card_code: undefined },
      { method: "card", amount: 5, gift_card_code: undefined },
    ]);
  },
};

/** 5 € cash + 5 € card + 5 € cheque: three Payment methods read "paiement mixte". */
export const ThreeModesReadPaiementMixte: Story = {
  render: () => (
    <PaymentPanelHarness
      defaults={{
        ...multiPayForm,
        payment_splits: [
          { method: "cash", amount: 5 },
          { method: "card", amount: 5 },
        ],
      }}
      onSubmit={createSubmitSpy()}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectSubmitButton(canvas, "Montant insuffisant", "disabled");

    await userEvent.click(canvas.getByRole("button", { name: "+ paiement" }));
    const third = paymentRow(canvas, 3);
    await userEvent.click(third.getByRole("button", { name: "Chèque" }));
    await typeAmount(third, "5");

    const submit = await expectSubmitButton(
      canvas,
      "Encaisser 15,00 € · paiement mixte",
      "enabled",
    );
    await expect(submit).toHaveClass("MuiButton-colorPrimary");

    await userEvent.click(submit);
    await waitFor(() => expect(getSubmitSpy()).toHaveBeenCalledTimes(1));
    expect(submittedPayload().payment_splits).toEqual([
      { method: "cash", amount: 5 },
      { method: "card", amount: 5 },
      { method: "check", amount: 5 },
    ]);
  },
};

/** A scanned gift card covering the whole Sale, after the till's untouched Payment. */
export const GiftCardRowShowsChip: Story = {
  render: () => (
    <PaymentPanelHarness
      defaults={{
        ...fractionalGlobalPromo10Form,
        payment_splits: [
          emptyPaymentSplit(),
          {
            method: "giftcard",
            amount: DUE_20_98,
            gift_card_barcode: "GC-0042",
            gift_card_id: 42,
            gift_card_current_value: 50,
          },
        ],
      }}
      onSubmit={createSubmitSpy()}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const giftCardRow = paymentRow(canvas, 2);

    await expect(
      giftCardRow.getByText(
        (_, element) =>
          element?.classList.contains("MuiChip-label") === true &&
          normalizeMoneyText(element.textContent ?? "") ===
            normalizeMoneyText(`Avoir: GC-0042 - ${formatCurrency(50)}`),
      ),
    ).toBeInTheDocument();
    await expect(
      giftCardRow.queryByRole("group", { name: "Mode de paiement" }),
    ).not.toBeInTheDocument();
    await expect(giftCardRow.getByLabelText(/Montant/i)).toBeDisabled();
    await expect(giftCardRow.getByLabelText(/Montant/i)).toHaveValue(DUE_20_98);
    await expect(
      giftCardRow.getByRole("button", { name: "Retirer le paiement 2" }),
    ).toBeEnabled();
    // The other Payment keeps its tiles.
    await expect(pressedTiles(paymentRow(canvas, 1))).toEqual([]);

    // The empty Payment needs no mode: the gift card alone records the Sale, named as Store credit.
    const submit = await expectSubmitButton(
      canvas,
      "Encaisser 20,98 € · Avoir",
      "enabled",
    );
    await expect(submit).toHaveClass("MuiButton-colorSecondary");
    await userEvent.click(submit);
    await waitFor(() => expect(getSubmitSpy()).toHaveBeenCalledTimes(1));
    expect(buildTransactionBody(submittedPayload(), 101).payments).toEqual([
      { method: "giftcard", amount: DUE_20_98, gift_card_code: "GC-0042" },
    ]);
  },
};

const nowIso = new Date().toISOString();

const tillSession: CashSession = {
  id: 101,
  createdAt: nowIso,
  updatedAt: nowIso,
  opening_amount: 100,
  closing_amount: null,
  expected_amount: null,
  difference_amount: 0,
  status: "open",
  notes: null,
  closed_at: null,
  cash_register_id: 11,
  user_id: 1,
  CashRegister: { id: 11, name: "Caisse A", is_active: true, recyclery_id: 1 },
};

function TillPaymentPanel() {
  const pos = usePointOfSale({
    activeSession: tillSession,
    user: null,
    triggerPrintReceipt: () => undefined,
  });
  return (
    <FormProvider {...pos.form}>
      <form onSubmit={pos.form.handleSubmit(pos.handleValidateCart)}>
        <PaymentPanel
          paymentFields={pos.paymentFields}
          appendPayment={pos.appendPayment}
          removePayment={pos.removePayment}
          giftCardScanInput={pos.giftCardScanInput}
          setGiftCardScanInput={pos.setGiftCardScanInput}
          onScanGiftCard={pos.handleScanGiftCard}
        />
      </form>
    </FormProvider>
  );
}

/** The till's own form (`usePointOfSale`), its cart restored from the saved draft; selling is faked. */
function TillHarness({ onSell }: { onSell: (body: unknown) => void }) {
  const [queryClient] = useState(() => {
    writePosCartDraft(tillSession.id, {
      tabValue: 0,
      carts: [fractionalGlobalPromoCart],
    });
    installFakeServer({
      post: (url, _config, body) => {
        if (url !== "/api/sales-transactions") {
          return Promise.reject(new Error(`Unhandled POST ${url}`));
        }
        onSell(body);
        return ok({
          transaction: makeSellTransaction(buildCartForm(fractionalGlobalPromoCart)),
        });
      },
    });
    return new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  });

  useEffect(() => {
    // "Imprimer le ticket de caisse ?": no.
    const originalConfirm = window.confirm;
    window.confirm = () => false;
    return () => {
      window.confirm = originalConfirm;
      restoreAxios();
      clearPosCartDraft();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TillPaymentPanel />
    </QueryClientProvider>
  );
}

/** After a Sale the till is back to one new Payment: no mode pre-selected, no amount. */
export const TillBackToEmptyPaymentAfterSale: Story = {
  render: () => {
    const onSell = fn().mockName("createSell");
    setSubmitSpy(onSell);
    return <TillHarness onSell={onSell} />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const due = roundCurrency(getCartTotal(fractionalGlobalPromoCart));

    const first = paymentRow(canvas, 1);
    await expect(pressedTiles(first)).toEqual([]);
    await userEvent.click(first.getByRole("button", { name: "Espèces" }));
    await typeAmount(first, "20");
    await userEvent.click(canvas.getByRole("button", { name: "+ paiement" }));
    const second = paymentRow(canvas, 2);
    await userEvent.click(second.getByRole("button", { name: "Carte bancaire" }));
    await typeAmount(second, String(roundCurrency(due - 20)));

    await userEvent.click(
      await expectSubmitButton(
        canvas,
        `Encaisser ${formatCurrency(due)} · Espèces + Carte bancaire`,
        "enabled",
      ),
    );
    const onSell = getSubmitSpy()!;
    await waitFor(() => expect(onSell).toHaveBeenCalledTimes(1));
    expect(
      (onSell.mock.calls[0]?.[0] as ReturnType<typeof buildTransactionBody>)
        .payments,
    ).toEqual([
      { method: "cash", amount: 20, gift_card_code: undefined },
      { method: "card", amount: roundCurrency(due - 20), gift_card_code: undefined },
    ]);

    await waitFor(() =>
      expect(canvas.queryByRole("group", { name: "Paiement 2" })).toBeNull(),
    );
    const next = paymentRow(canvas, 1);
    await expect(pressedTiles(next)).toEqual([]);
    await expect(next.getByLabelText(/Montant/i)).toHaveValue(null);
    await expect(canvas.getByText("Paiements")).toBeInTheDocument();
    // The cart was the till's last one: empty, so the button is back to a disabled "Encaisser".
    await expectSubmitButton(canvas, "Encaisser", "disabled");
  },
};
