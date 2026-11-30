import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { mockCategories, mockStores, noopSubmit } from "../../stories/fixtures";
import {
  expectModalClosed,
  openModal,
  subcategoryField,
} from "../../stories/touchCategoryPicker";
import { PromoForm } from "./PromoForm";

const meta = {
  title: "Forms/PromoForm",
  component: PromoForm,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Promotion form: percentage discount on a category/subcategory, date range, active flag, and optional store multi-select.",
      },
    },
  },
  args: {
    formId: "promo-form",
    defaultValues: {},
    categories: mockCategories,
    stores: mockStores,
    onSubmit: noopSubmit,
  },
} satisfies Meta<typeof PromoForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AllStores: Story = {
  args: {
    defaultValues: {
      category_id: 1,
      promotionValue: 20,
      isActive: true,
      stores: [""],
    },
  },
};

export const WithSubcategory: Story = {
  args: {
    defaultValues: {
      category_id: 1,
      subcategory_id: 12,
      promotionValue: 10,
      isActive: true,
      stores: [1],
    },
  },
};

export const SubmitWithNullEndDate: Story = {
  args: {
    onSubmit: fn((data: unknown) => data).mockName("onSubmit"),
    defaultValues: {
      category_id: 1,
      subcategory_id: "",
      promotionValue: 15,
      startDate: new Date("2026-01-15"),
      endDate: null,
      isActive: true,
      stores: [""],
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: /Submit/i }));

    await expect(args.onSubmit).toHaveBeenCalled();
    const payload = args.onSubmit.mock.calls[0]?.[0] as {
      endDate: unknown;
      promotionValue: unknown;
    };
    expect(payload.endDate).toBeNull();
    expect(typeof payload.promotionValue).toBe("number");
    expect(payload.promotionValue).toBe(15);
  },
};

/** A Category promotion may cover the whole Category: touch mode offers the « Aucune » card here. */
export const TouchWholeCategory: Story = {
  globals: { touchLayout: "on" },
  args: { defaultValues: { category_id: 1, subcategory_id: 12 } },
  play: async ({ canvasElement }) => {
    const modal = await openModal(canvasElement, subcategoryField(canvasElement));
    await expect(modal.option(/^Aucune$/)).toHaveStyle({ borderStyle: "dashed" });
    await expect(modal.option(/^Aucune$/)).toHaveAttribute("aria-pressed", "false");

    await modal.tap("Aucune");
    await expectModalClosed(canvasElement);
    await expect(subcategoryField(canvasElement)).toHaveTextContent("Aucune");

    const reopened = await openModal(canvasElement, subcategoryField(canvasElement));
    await expect(reopened.option(/^Aucune$/)).toHaveAttribute("aria-pressed", "true");
  },
};
