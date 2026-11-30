import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { mockCategories, mockCollectionPoints } from "../../../stories/fixtures";
import axiosInstance from "../../../services/api/axios";
import { toIsoDate } from "../../../services/dateService";
import { expectCategoryFilter } from "../../../stories/touchCategoryPicker";
import { ArrivalFilterForm } from "./ArrivalFilterForm";

function StoryWrapper() {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  const today = toIsoDate(new Date());

  useEffect(() => {
    const originalGet = axiosInstance.get.bind(axiosInstance);
    axiosInstance.get = ((url: string, config?: unknown) => {
      if (url === "/api/collection-points") {
        return Promise.resolve({
          data: { success: true, data: mockCollectionPoints },
        } as never);
      }
      return originalGet(url, config as never);
    }) as typeof axiosInstance.get;
    return () => {
      axiosInstance.get = originalGet;
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ArrivalFilterForm
        categories={mockCategories}
        defaultValues={{
          date_from: today,
          date_to: today,
          category_id: "",
          source_type: "",
          collection_point_id: "",
        }}
        onChange={(values) => console.log("[arrival filters]", values)}
      />
    </QueryClientProvider>
  );
}

const meta = {
  title: "Forms/ArrivalFilterForm",
  component: StoryWrapper,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Debounced arrival history filters (category, date range, source type, collection point).",
      },
    },
  },
} satisfies Meta<typeof StoryWrapper>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** « Toutes les catégories » is a real choice here: a dashed option. A Category closes the modal, with no second step. */
export const TouchCategoryFilter: Story = {
  globals: { touchLayout: "on" },
  play: async ({ canvasElement }) => {
    await expectCategoryFilter(canvasElement, { allLabel: "Toutes les catégories", categories: mockCategories });
  },
};
