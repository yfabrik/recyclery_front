import { List } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { SystemDatabaseDto } from "@recyclerie/api/responses/system";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { expect, within } from "storybook/test";
import {
  apiError,
  installFakeServer,
  ok,
  restoreAxios,
} from "../../stories/fakeAxios";
import { MiB } from "../../stories/fixtures/bytes";
import { DatabaseInfoItem } from "./DatabaseInfoItem";

/** `GET /api/system/database` answers with this database. */
const answer = (database: SystemDatabaseDto) => () => ok(database);

interface StoryWrapperProps {
  /** What the server answers to `GET /api/system/database`. */
  respond: () => Promise<unknown>;
}

function StoryWrapper({ respond }: StoryWrapperProps) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  // Installed synchronously during the first render: see `stories/fakeAxios`.
  useState(() => {
    installFakeServer({
      get: (url) =>
        url === "/api/system/database"
          ? respond()
          : apiError(404, `Unhandled GET ${url}`),
    });
    return null;
  });
  useEffect(() => restoreAxios, []);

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
