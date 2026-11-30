import { Box, Button } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { AuthProvider } from "../contexts/AuthContext";
import type { OptionLook } from "../constants/optionLooks";
import { TouchLayoutProvider } from "../contexts/TouchLayoutContext";
import type { AuthUserModel } from "../interfaces/Models";
import { installFakeServer, ok, restoreAxios } from "../stories/fakeAxios";
import { mockCategories } from "../stories/fixtures/categories";
import { expectModalClosed, openModal, selectField } from "../stories/touchCategoryPicker";
import { VIEWPORT_OPTIONS } from "../stories/viewports";
import { FormCategorySelect } from "./forms/CategoryFields";
import Navbar from "./Navbar";

const admin = {
  id: 1,
  username: "marie",
  email: "marie@recyclerie.fr",
  role: "admin",
  phone: null,
} satisfies AuthUserModel;

/** What a device keeps between visits. Each story starts without them, then puts them back. */
const DEVICE_KEYS = ["token", "touchLayout", "touchCardLook"] as const;

/** The Navbar renders nothing when signed out: an unsigned token with an hour left, and its profile. */
const signInOnThisDevice = () => {
  const saved = DEVICE_KEYS.map((key) => [key, localStorage.getItem(key)] as const);
  DEVICE_KEYS.forEach((key) => localStorage.removeItem(key));
  const expiry = Math.floor(Date.now() / 1000) + 3600;
  localStorage.setItem("token", `story.${btoa(JSON.stringify({ exp: expiry }))}.unsigned`);
  installFakeServer({ get: () => ok({ user: admin, permissions: [], permissionsByModule: {} }) });

  return () => {
    restoreAxios();
    saved.forEach(([key, value]) => {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    });
  };
};

/** A filter bar field, to see which look its category modal takes. */
function FilterBarDemo() {
  const form = useForm<{ category_id: number | "" }>({ defaultValues: { category_id: "" } });
  return (
    <FormCategorySelect
      control={form.control}
      name="category_id"
      label="Catégorie"
      categories={mockCategories}
      emptyOption={{ value: "", label: "Toutes les catégories", showInTouchModal: true }}
    />
  );
}

/**
 * The Navbar on its own provider, which reads what the device saved: the toolbar switches of
 * Storybook do not apply here. « Recharger la page » drops all React state, like a reload.
 */
function DeviceDemo() {
  const [visit, setVisit] = useState(0);
  return (
    <>
      <Box sx={{ pt: 12, px: 2, maxWidth: 400 }}>
        <TouchLayoutProvider key={visit}>
          <AuthProvider>
            <Navbar onMenuToggle={() => {}} />
          </AuthProvider>
          <FilterBarDemo />
        </TouchLayoutProvider>
        <Button onClick={() => setVisit((previous) => previous + 1)}>Recharger la page</Button>
      </Box>
    </>
  );
}

/** The accessible name of the Vêtements option in each look. */
const CLOTHES_NAMES = {
  cards: "Vêtements 2 sous-catégories",
  tiles: "Vêtements",
} as const satisfies Record<OptionLook, string>;

const navbar = (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  const press = async (name: string) => userEvent.click(await canvas.findByRole("button", { name }));
  return {
    press,
    lookButton: () => canvas.queryByRole("button", { name: /^Afficher en/ }),
    /** Opens the filter's category modal: only a vertical card names its Subcategory count. */
    expectModalLook: async (look: OptionLook) => {
      const modal = await openModal(canvasElement, selectField(canvasElement));
      await expect(modal.option(/^Vêtements/)).toHaveAccessibleName(CLOTHES_NAMES[look]);
      await modal.tap("Fermer");
      await expectModalClosed(canvasElement);
    },
    /** Hovers a button, checks that its tooltip shows, then waits for the tooltip to leave. */
    expectTooltip: async (name: string, tooltip: string) => {
      const button = await canvas.findByRole("button", { name });
      const page = within(canvasElement.ownerDocument.body);
      // The button clicked before may still be fading its own tooltip out.
      const shown = () => page.queryAllByRole("tooltip").map((element) => element.textContent);
      await userEvent.hover(button);
      await waitFor(() => expect(shown()).toContain(tooltip));
      await userEvent.unhover(button);
      await waitFor(() => expect(shown()).not.toContain(tooltip));
    },
  };
};

const meta = {
  title: "Layout/Navbar",
  component: Navbar,
  parameters: {
    layout: "fullscreen",
    viewport: { options: VIEWPORT_OPTIONS },
    docs: {
      description: {
        component:
          "In touch mode, a button next to the touch mode one switches the category modal between « Cartes » and « Tuiles ». The choice is saved on the device.",
      },
    },
  },
  args: { onMenuToggle: () => {} },
  beforeEach: signInOnThisDevice,
  render: () => <DeviceDemo />,
} satisfies Meta<typeof Navbar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const LookButton: Story = {
  play: async ({ canvasElement }) => {
    const { press, lookButton, expectTooltip, expectModalLook } = navbar(canvasElement);

    // Classic mode: no button.
    await expect(
      await within(canvasElement).findByRole("button", { name: "Activer le mode tactile" }),
    ).toBeVisible();
    await expect(lookButton()).not.toBeInTheDocument();

    // Touch mode: the button names the look it switches to, like the touch mode button.
    await press("Activer le mode tactile");
    await expectTooltip("Afficher en tuiles", "Tuiles");
    await expectModalLook("cards");
    await press("Afficher en tuiles");
    await expectTooltip("Afficher en cartes", "Cartes");
    await expectModalLook("tiles");
    await press("Afficher en cartes");
    await expectTooltip("Afficher en tuiles", "Tuiles");
    await expectModalLook("cards");

    await press("Activer le mode classique");
    await waitFor(() => expect(lookButton()).not.toBeInTheDocument());
  },
};

export const LookSurvivesReload: Story = {
  play: async ({ canvasElement }) => {
    const { press, lookButton, expectModalLook } = navbar(canvasElement);
    const reload = () => press("Recharger la page");
    const expectLookButton = (name: string) =>
      waitFor(() => expect(lookButton()).toHaveAccessibleName(name));

    await press("Activer le mode tactile");
    await press("Afficher en tuiles");
    await reload();
    await expectLookButton("Afficher en cartes");
    await expectModalLook("tiles");

    // Back to the default: that choice is saved too.
    await press("Afficher en cartes");
    await reload();
    await expectLookButton("Afficher en tuiles");
    await expectModalLook("cards");

    // The look is its own setting: leaving touch mode does not forget it.
    await press("Afficher en tuiles");
    await press("Activer le mode classique");
    await reload();
    await press("Activer le mode tactile");
    await expectLookButton("Afficher en cartes");
  },
};

/** The most crowded Navbar, an admin's in touch mode, with the extra card look button. */
export const FitsTheKioskInTouchMode: Story = {
  globals: { touchLayout: "on", viewport: { value: "kiosk" } },
  play: async ({ canvasElement }) => {
    const view = canvasElement.ownerDocument.defaultView;
    await expect(view?.innerWidth).toBe(1280);
    const { press, lookButton } = navbar(canvasElement);
    await press("Activer le mode tactile");
    await waitFor(() => expect(lookButton()).toBeInTheDocument());

    const buttons = () => within(within(canvasElement).getByRole("banner")).getAllByRole("button");
    // The menu, the 7 quick links of an admin, then the card look, touch mode, notifications and user.
    await expect(buttons()).toHaveLength(12);
    const offScreen = () =>
      buttons()
        .filter((button) => button.getBoundingClientRect().right > 1280)
        .map((button) => button.getAttribute("aria-label") ?? button.textContent);
    // Waits out the transitions of the buttons.
    await waitFor(() => expect(offScreen()).toEqual([]));
  },
};
