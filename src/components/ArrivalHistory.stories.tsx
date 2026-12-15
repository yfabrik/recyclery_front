import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AuthProvider } from "../contexts/AuthContext";
import type { ArrivalWithLabelStateDto } from "@recyclerie/api/responses/arrivals";
import axiosInstance from "../services/api/axios";
import { mockCategories } from "../stories/fixtures/categories";
import { ArrivalHistory } from "./ArrivalHistory";

const nowIso = new Date().toISOString();
const twoHoursAgoIso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

const mockArrivals: ArrivalWithLabelStateDto[] = [
  {
    id: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
    category_id: 1,
    subcategory_id: 11,
    weight: 25.5,
    arrival_date: nowIso,
    arrival_time: "10:30",
    source_type: "point",
    collection_point_id: 1,
    source_details: "",
    notes: "",
    status: "received",
    processed_by: 1,
    labeled_item_count: 0,
    is_deletable: true,
    categorie: {
      id: 1,
      name: "Vêtements",
      description: null,
      icon: null,
      parent_id: null,
    },
    subcategorie: {
      id: 11,
      name: "Homme",
      description: null,
      icon: null,
      parent_id: 1,
    },
    User: {
      id: 1,
      username: "marie",
      email: "marie@recyclerie.fr",
      role: "employee",
    },
  },
  {
    id: 2,
    createdAt: nowIso,
    updatedAt: nowIso,
    category_id: 2,
    subcategory_id: null,
    weight: 8,
    arrival_date: nowIso,
    arrival_time: "14:15",
    source_type: "apport",
    collection_point_id: null,
    source_details: "Don volontaire",
    notes: "",
    status: "received",
    processed_by: 1,
    labeled_item_count: 3,
    is_deletable: false,
    categorie: {
      id: 2,
      name: "Livres",
      description: null,
      icon: null,
      parent_id: null,
    },
    User: {
      id: 1,
      username: "marie",
      email: "marie@recyclerie.fr",
      role: "employee",
    },
  },
  {
    id: 3,
    createdAt: twoHoursAgoIso,
    updatedAt: twoHoursAgoIso,
    category_id: 1,
    subcategory_id: null,
    weight: 12,
    arrival_date: twoHoursAgoIso,
    arrival_time: "08:45",
    source_type: "apport",
    collection_point_id: null,
    source_details: "",
    notes: "",
    status: "received",
    processed_by: 1,
    labeled_item_count: 0,
    is_deletable: false,
    categorie: {
      id: 1,
      name: "Vêtements",
      description: null,
      icon: null,
      parent_id: null,
    },
    User: {
      id: 1,
      username: "marie",
      email: "marie@recyclerie.fr",
      role: "employee",
    },
  },
];

function StoryWrapper({ empty = false }: { empty?: boolean }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );

  useEffect(() => {
    const originalGet = axiosInstance.get.bind(axiosInstance);
    axiosInstance.get = ((url: string, config?: unknown) => {
      if (url === "/api/arrivals") {
        return Promise.resolve({
          data: {
            success: true,
            data: empty ? [] : mockArrivals,
            pagination: {
              total: empty ? 0 : mockArrivals.length,
              page: 1,
              perPage: 50,
              totalPages: 1,
              hasNext: false,
              hasPrevious: false,
            },
          },
        } as never);
      }
      if (url === "/api/arrivals/stats/by-category") {
        return Promise.resolve({
          data: {
            success: true,
            data: empty
              ? []
              : mockArrivals.map((arrival) => ({
                  count: 1,
                  total_weight: arrival.weight,
                  categorie: arrival.categorie,
                })),
          },
        } as never);
      }
      if (url === "/api/collection-points") {
        return Promise.resolve({
          data: { success: true, data: [] },
        } as never);
      }
      return originalGet(url, config as never);
    }) as typeof axiosInstance.get;
    return () => {
      axiosInstance.get = originalGet;
    };
  }, [empty]);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ArrivalHistory categories={mockCategories} />
      </AuthProvider>
    </QueryClientProvider>
  );
}

const meta = {
  title: "POS/ArrivalHistory",
  component: StoryWrapper,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Arrival history table with ArrivalFilterForm and pagination. Row 1 is deletable, row 2 is a labelled arrival (delete disabled, tooltip asks to delete its items first), row 3 is past the delete window.",
      },
    },
  },
} satisfies Meta<typeof StoryWrapper>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => <StoryWrapper />,
};

export const Empty: Story = {
  render: () => <StoryWrapper empty />,
};
