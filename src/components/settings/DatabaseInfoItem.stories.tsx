import { List } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { SystemDatabaseResponse } from "@recyclerie/api/responses/system";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { expect, within } from "storybook/test";
import axiosInstance from "../../services/api/axios";
import { DatabaseInfoItem } from "./DatabaseInfoItem";

type Respond = () => Promise<{ data: SystemDatabaseResponse }>;

const MiB = 1024 * 1024;

const answer =
  (data: SystemDatabaseResponse["data"]): Respond =>
  () =>
    Promise.resolve({ data: { success: true, data } });

// `respond` is read by the mock installed in `beforeEach`, before the story renders.
function StoryWrapper(_props: { respond: Respond }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <List dense>
        <DatabaseInfoItem />
      </List>
    </QueryClientProvider>
  );
}

const meta = {
  title: "Settings/DatabaseInfoItem",
  component: StoryWrapper,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          'The "Base de données" line of the Settings page. Mocks `GET /api/system/database`.',
      },
    },
  },
  beforeEach: ({ args }) => {
    const originalGet = axiosInstance.get.bind(axiosInstance);
    axiosInstance.get = ((url: string, config?: unknown) =>
      url === "/api/system/database"
        ? args.respond()
        : originalGet(url, config as never)) as typeof axiosInstance.get;
    return () => {
      axiosInstance.get = originalGet;
    };
  },
} satisfies Meta<typeof StoryWrapper>;

export default meta;
type Story = StoryObj<typeof meta>;

// Testing Library collapses Intl's no-break spaces, so plain spaces match.
export const MariaDB: Story = {
  args: {
    respond: answer({
      dialect: "mariadb",
      version: "11.4.13",
      usedBytes: Math.round(18.1 * MiB),
      diskBytes: Math.round(33.1 * MiB),
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText(
        "MariaDB 11.4.13 – 18,1 Mo utilisés (33,1 Mo sur disque)",
      ),
    ).toBeInTheDocument();
    await expect(canvas.getByText("Base de données")).toBeInTheDocument();
  },
};

export const SQLite: Story = {
  args: {
    respond: answer({
      dialect: "sqlite",
      version: "3.44.2",
      usedBytes: Math.round(7.4 * MiB),
      diskBytes: Math.round(8.5 * MiB),
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText(
        "SQLite 3.44.2 – 7,4 Mo utilisés (8,5 Mo sur disque)",
      ),
    ).toBeInTheDocument();
  },
};

export const SizeUnavailable: Story = {
  args: {
    respond: answer({
      dialect: "mariadb",
      version: "11.4.13",
      usedBytes: null,
      diskBytes: null,
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText("MariaDB 11.4.13 – Taille indisponible"),
    ).toBeInTheDocument();
  },
};

export const Loading: Story = {
  args: { respond: () => new Promise(() => {}) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Chargement…")).toBeInTheDocument();
  },
};

export const Unavailable: Story = {
  args: { respond: () => Promise.reject(new Error("Network Error")) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Indisponible")).toBeInTheDocument();
  },
};
