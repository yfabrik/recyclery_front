import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  mockCategories,
  mockCollectionPoints,
  noopSubmit,
} from "../../stories/fixtures";
import { expectSubcategoryRequired } from "../../stories/touchCategoryPicker";
import { ArrivalForm } from "./ArrivalForm";

const meta = {
  title: "Forms/ArrivalForm",
  component: ArrivalForm,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    // ArrivalForm renders its own submit button, so skip the global one.
    formSubmit: false,
    docs: {
      description: {
        component:
          "Records incoming stock by source type (collection point, voluntary drop-off, house clearance). Uses FormCategorySubcategoryFields and optional collection point select.",
      },
    },
  },
  args: {
    formId: "arrival-form",
    categories: mockCategories,
    collectionPoints: mockCollectionPoints,
    loading: false,
    onSubmit: noopSubmit,
  },
} satisfies Meta<typeof ArrivalForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithCollectionPoint: Story = {
  args: {
    defaultValues: {
      source_type: "point",
      collection_point_id: 1,
    },
  },
};

export const Prefilled: Story = {
  args: {
    defaultValues: {
      category_id: 1,
      subcategory_id: 11,
      weight: 12.5,
      source_type: "apport",
      source_details: "Don volontaire — famille Martin",
    },
  },
};

/** A Subcategory is required: no empty option in the touch modal, and submit still refuses none. */
export const TouchSubcategoryRequired: Story = {
  globals: { touchLayout: "on" },
  play: async ({ canvasElement }) => {
    await expectSubcategoryRequired(canvasElement, {
      categories: mockCategories,
      submit: "Enregistrer",
      error: "Sous-categorie requise",
    });
  },
};
