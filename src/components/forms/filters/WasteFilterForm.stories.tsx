import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, waitFor } from "storybook/test";
import { mockCategories } from "../../../stories/fixtures";
import { toIsoDate } from "../../../services/dateService";
import {
  expectCategoryFilter,
  expectModalClosed,
  openModal,
  selectField,
} from "../../../stories/touchCategoryPicker";
import { WasteFilterForm } from "./WasteFilterForm";

const today = toIsoDate(new Date());

const meta = {
  title: "Forms/WasteFilterForm",
  component: WasteFilterForm,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Debounced waste disposal filters (category, disposal type, date range).",
      },
    },
  },
  args: {
    categories: mockCategories,
    defaultValues: {
      category_id: "",
      disposal_type: "",
      date_from: today,
      date_to: today,
    },
    onChange: (values: unknown) => console.log("[waste filters]", values),
  },
} satisfies Meta<typeof WasteFilterForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** « Toutes » is a real choice here: a dashed option. A Category closes the modal, with no second step. */
export const TouchCategoryFilter: Story = {
  globals: { touchLayout: "on" },
  play: async ({ canvasElement }) => {
    await expectCategoryFilter(canvasElement, { allLabel: "Toutes", categories: mockCategories });
  },
};

/** Longer than the 1s debounce between a change and `onChange`. */
const pastTheDebounce = () => new Promise((resolve) => setTimeout(resolve, 1500));

/**
 * Picking the current filter again changes nothing, like in the dropdown: `onChange` would send the
 * list back to its first page.
 */
export const TouchReselectCurrentFilter: Story = {
  globals: { touchLayout: "on" },
  args: { onChange: fn() },
  play: async ({ args, canvasElement }) => {
    const tapCard = async (name: RegExp) => {
      const modal = await openModal(canvasElement, selectField(canvasElement));
      await modal.tap(name);
      await expectModalClosed(canvasElement);
    };

    await tapCard(/^Toutes$/);
    await pastTheDebounce();
    await expect(args.onChange).not.toHaveBeenCalled();

    await tapCard(/^Vêtements/);
    await waitFor(() => expect(args.onChange).toHaveBeenCalledTimes(1), { timeout: 3000 });
    await expect(args.onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ category_id: mockCategories[0].id }),
    );

    await tapCard(/^Vêtements/);
    await pastTheDebounce();
    await expect(args.onChange).toHaveBeenCalledTimes(1);
  },
};
