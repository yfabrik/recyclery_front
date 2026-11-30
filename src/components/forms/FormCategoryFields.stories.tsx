import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Button, Dialog, DialogContent, Grid, Paper } from "@mui/material";
import type { ComponentProps } from "react";
import { useForm } from "react-hook-form";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { useTouchLayout } from "../../contexts/TouchLayoutContext";
import { mockCategories } from "../../stories/fixtures";
import {
  expectModalClosed,
  findModal,
  openModal,
  selectField,
  subcategoryField,
} from "../../stories/touchCategoryPicker";
import {
  FormCategorySelect,
  FormCategorySubcategoryFields,
  FormSubcategorySelect,
} from "./CategoryFields";

type FormValues = {
  category_id: number | "";
  subcategory_id: number | "" | null;
};

function CategorySelectDemo() {
  const form = useForm<FormValues>({
    defaultValues: { category_id: "", subcategory_id: "" },
  });
  return (
    <Paper sx={{ p: 2, maxWidth: 400 }}>
      <FormCategorySelect
        control={form.control}
        name="category_id"
        categories={mockCategories}
        label="Catégorie"
      />
    </Paper>
  );
}

function SubcategorySelectDemo() {
  const form = useForm<FormValues>({
    defaultValues: { category_id: 1, subcategory_id: "" },
  });
  return (
    <Paper sx={{ p: 2, maxWidth: 400 }}>
      <FormSubcategorySelect
        control={form.control}
        setValue={form.setValue}
        subcategoryFieldName="subcategory_id"
        categoryFieldName="category_id"
        categories={mockCategories}
        label="Sous-catégorie"
        hideWhenEmpty={false}
      />
    </Paper>
  );
}

function CompoundFieldsDemo({
  defaultValues = { category_id: "", subcategory_id: "" },
  categoryEmptyOption,
}: {
  defaultValues?: FormValues;
  categoryEmptyOption?: ComponentProps<typeof FormCategorySelect>["emptyOption"];
}) {
  const form = useForm<FormValues>({ defaultValues });
  return (
    <Box sx={{ maxWidth: 720 }}>
      <Grid container spacing={2}>
        <FormCategorySubcategoryFields
          control={form.control}
          setValue={form.setValue}
          categories={mockCategories}
          categoryEmptyOption={categoryEmptyOption}
        />
      </Grid>
    </Box>
  );
}

/** Flips touch mode under mounted fields, as the Navbar button does under a filter bar. */
function TouchModeSwitchDemo() {
  const { toggleTouchLayout } = useTouchLayout();
  return (
    <>
      <Button onClick={toggleTouchLayout} sx={{ mb: 2 }}>
        Basculer le mode tactile
      </Button>
      <CompoundFieldsDemo />
    </>
  );
}

/** Picks Vêtements then Femme from the dropdown menus, and checks that no modal shows up. */
const pickFromDropdowns = async (canvasElement: HTMLElement) => {
  const page = within(canvasElement.ownerDocument.body);
  const pick = async (field: HTMLElement, option: string) => {
    await userEvent.click(field);
    const menu = await page.findByRole("listbox");
    await expect(page.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(within(menu).getByRole("option", { name: option }));
    await waitFor(() => expect(page.queryByRole("listbox", { hidden: true })).not.toBeInTheDocument());
  };

  await pick(selectField(canvasElement), "Vêtements");
  await pick(subcategoryField(canvasElement), "Femme");
  await expect(selectField(canvasElement)).toHaveTextContent("Vêtements");
  await expect(subcategoryField(canvasElement)).toHaveTextContent("Femme");
};

const meta = {
  title: "Forms/FormCategoryFields",
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Isolated FormBase category/subcategory selects. Use FormCategorySubcategoryFields in full forms for the two-column layout. In touch mode both fields open a modal of big buttons instead of the dropdown menu.",
      },
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const CategorySelect: Story = {
  render: () => <CategorySelectDemo />,
};

export const SubcategorySelect: Story = {
  render: () => <SubcategorySelectDemo />,
};

export const CategorySubcategoryFields: Story = {
  render: () => <CompoundFieldsDemo />,
};

export const TouchCategoryThenSubcategory: Story = {
  globals: { touchLayout: "on" },
  render: () => <CompoundFieldsDemo />,
  play: async ({ canvasElement }) => {
    const modal = await openModal(canvasElement, selectField(canvasElement));
    await waitFor(() => expect(modal.title()).toBeVisible());
    await expect(modal.title()).toHaveTextContent(/^Catégorie$/);
    await expect(modal.option(/^Vêtements/)).toHaveAccessibleName("Vêtements 2 sous-catégories");
    await expect(modal.option(/^Mobilier/)).toHaveAccessibleName("Mobilier 1 sous-catégorie");
    await expect(modal.option(/^Livres/)).toHaveAccessibleName("Livres");

    // After a tap, no option takes the focus: the browser could draw a ring around it.
    const expectNoFocusedOption = () =>
      expect(modal.options()).not.toContain(canvasElement.ownerDocument.activeElement);
    await expectNoFocusedOption();

    await modal.tap(/^Vêtements/);
    await expect(modal.title()).toHaveTextContent("Catégorie › Vêtements");
    await expect(selectField(canvasElement)).toHaveTextContent("Vêtements");
    await expectNoFocusedOption();

    await modal.tap("Femme");
    await expectModalClosed(canvasElement);
    await expect(selectField(canvasElement)).toHaveTextContent("Vêtements");
    await expect(subcategoryField(canvasElement)).toHaveTextContent("Femme");
  },
};

/** The combined fields offer the empty Category too, where it is a real choice. */
export const TouchEmptyCategoryOfTheCombinedFields: Story = {
  globals: { touchLayout: "on" },
  render: () => (
    <CompoundFieldsDemo categoryEmptyOption={{ value: "", label: "Toutes", showInTouchModal: true }} />
  ),
  play: async ({ canvasElement }) => {
    const modal = await openModal(canvasElement, selectField(canvasElement));
    await expect(modal.option(/^Toutes$/)).toHaveAttribute("aria-pressed", "true");
  },
};

export const TouchCategoryWithoutSubcategory: Story = {
  globals: { touchLayout: "on" },
  render: () => <CompoundFieldsDemo />,
  play: async ({ canvasElement }) => {
    const modal = await openModal(canvasElement, selectField(canvasElement));
    await modal.tap("Livres");

    await expectModalClosed(canvasElement);
    await expect(selectField(canvasElement)).toHaveTextContent("Livres");
  },
};

export const TouchSubcategoryAndBack: Story = {
  globals: { touchLayout: "on" },
  render: () => <CompoundFieldsDemo defaultValues={{ category_id: 1, subcategory_id: 12 }} />,
  play: async ({ canvasElement }) => {
    const modal = await openModal(canvasElement, subcategoryField(canvasElement));

    await expect(modal.title()).toHaveTextContent("Catégorie › Vêtements");
    await expect(modal.option(/^Femme/)).toHaveAttribute("aria-pressed", "true");
    await expect(modal.option(/^Homme/)).toHaveAttribute("aria-pressed", "false");

    await modal.tap("Retour aux catégories");
    await expect(modal.title()).toHaveTextContent(/^Catégorie$/);
    await expect(modal.option(/^Vêtements/)).toHaveAttribute("aria-pressed", "true");
    await expect(modal.option(/^Mobilier/)).toHaveAttribute("aria-pressed", "false");
    await expect(modal.button("Retour aux catégories")).not.toBeInTheDocument();

    // The same Category again: the Subcategory is kept, and still marked.
    await modal.tap(/^Vêtements/);
    await expect(modal.option(/^Femme/)).toHaveAttribute("aria-pressed", "true");
    await expect(subcategoryField(canvasElement)).toHaveTextContent("Femme");

    // Another Category: written at once, and the Subcategory is cleared.
    await modal.tap("Retour aux catégories");
    await modal.tap(/^Mobilier/);
    await expect(modal.title()).toHaveTextContent("Catégorie › Mobilier");
    await expect(selectField(canvasElement)).toHaveTextContent("Mobilier");
    await expect(subcategoryField(canvasElement)).toHaveTextContent("Aucune");
    await expect(modal.option(/^Tables/)).toHaveAttribute("aria-pressed", "false");
  },
};

export const TouchCloseAtSubcategoryStep: Story = {
  globals: { touchLayout: "on" },
  render: () => <CompoundFieldsDemo />,
  play: async ({ canvasElement }) => {
    // The close button.
    const modal = await openModal(canvasElement, selectField(canvasElement));
    await modal.tap(/^Vêtements/);
    await modal.tap("Fermer");
    await expectModalClosed(canvasElement);
    await expect(selectField(canvasElement)).toHaveTextContent("Vêtements");
    await expect(subcategoryField(canvasElement)).toHaveTextContent("Aucune");

    // A tap beside the modal.
    const reopened = await openModal(canvasElement, selectField(canvasElement));
    await reopened.tap(/^Mobilier/);
    await reopened.tapAround();
    await expectModalClosed(canvasElement);
    await expect(selectField(canvasElement)).toHaveTextContent("Mobilier");
    await expect(subcategoryField(canvasElement)).toHaveTextContent("Aucune");
  },
};

export const ClassicDropdowns: Story = {
  render: () => <CompoundFieldsDemo />,
  play: async ({ canvasElement }) => {
    await expect(selectField(canvasElement)).toHaveAttribute("aria-haspopup", "listbox");
    await pickFromDropdowns(canvasElement);
  },
};

export const SwitchingTouchMode: Story = {
  render: () => <TouchModeSwitchDemo />,
  play: async ({ canvasElement }) => {
    const toggle = () =>
      userEvent.click(
        within(canvasElement).getByRole("button", { name: "Basculer le mode tactile" }),
      );

    await toggle();
    const modal = await openModal(canvasElement, selectField(canvasElement));
    // Not under the modal either: `hidden` finds a menu the modal covers.
    await expect(
      within(canvasElement.ownerDocument.body).queryByRole("listbox", { hidden: true }),
    ).not.toBeInTheDocument();
    await modal.tap(/^Livres/);
    await expectModalClosed(canvasElement);

    await toggle();
    await pickFromDropdowns(canvasElement);
  },
};

export const TouchSubcategorySelectAlone: Story = {
  globals: { touchLayout: "on" },
  render: () => <SubcategorySelectDemo />,
  play: async ({ canvasElement }) => {
    const modal = await openModal(canvasElement, subcategoryField(canvasElement));
    await expect(modal.title()).toHaveTextContent("Catégorie › Vêtements");
    await modal.tap("Femme");

    await expectModalClosed(canvasElement);
    await expect(subcategoryField(canvasElement)).toHaveTextContent("Femme");
  },
};

/** Each step takes the focus, on the current value if it has one: Tab carries on from there. */
export const TouchKeyboardFocus: Story = {
  globals: { touchLayout: "on" },
  render: () => <CompoundFieldsDemo />,
  play: async ({ canvasElement }) => {
    selectField(canvasElement).focus();
    await userEvent.keyboard("{Enter}");
    const modal = await findModal(canvasElement);
    const expectFocusOn = (name: string | RegExp) =>
      waitFor(() => expect(modal.option(name)).toHaveFocus());

    await expectFocusOn(/^Vêtements/);
    await userEvent.keyboard("{Enter}");
    await expectFocusOn("Homme");

    await userEvent.tab();
    await expect(modal.option("Femme")).toHaveFocus();

    const back = modal.option("Retour aux catégories");
    back.focus();
    await userEvent.keyboard("{Enter}");
    await expectFocusOn(/^Vêtements/);

    // Past Livres, to Mobilier.
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    await expectFocusOn("Tables");
    modal.option("Retour aux catégories").focus();
    await userEvent.keyboard("{Enter}");
    // Not the first one of the grid: the current value.
    await expectFocusOn(/^Mobilier/);
  },
};

/** The compound fields in touch mode, filled in: Vêtements, then Femme. */
const TOUCH_ON_WOMEN = {
  globals: { touchLayout: "on" },
  render: () => <CompoundFieldsDemo defaultValues={{ category_id: 1, subcategory_id: 12 }} />,
} satisfies Story;

/** Opens the modal from the Sous-catégorie field, and goes back to the Categories. */
const backToCategoriesFromSubcategory = async (canvasElement: HTMLElement) => {
  const modal = await openModal(canvasElement, subcategoryField(canvasElement));
  await modal.tap("Retour aux catégories");
  return modal;
};

/** A new Category redraws the Sous-catégorie field: the one now on screen gets the focus back. */
export const TouchFocusWhenTheOpenerIsRedrawn: Story = {
  ...TOUCH_ON_WOMEN,
  play: async ({ canvasElement }) => {
    const modal = await backToCategoriesFromSubcategory(canvasElement);
    await modal.tap(/^Mobilier/);
    await modal.tap("Fermer");
    await expectModalClosed(canvasElement);

    await waitFor(() => expect(subcategoryField(canvasElement)).toHaveFocus());
  },
};

/** The Sous-catégorie field leaves with a Category that has none: the Category field takes over. */
export const TouchFocusWhenTheOpenerLeaves: Story = {
  ...TOUCH_ON_WOMEN,
  play: async ({ canvasElement }) => {
    const modal = await backToCategoriesFromSubcategory(canvasElement);
    await modal.tap("Livres");
    await expectModalClosed(canvasElement);

    await expect(
      within(canvasElement).queryByRole("combobox", { name: /^Sous-catégorie/ }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(selectField(canvasElement)).toHaveFocus());
  },
};

/** Most of these forms live in a dialog: the modal stacks on it, and closes alone. */
export const TouchInsideAFormDialog: Story = {
  globals: { touchLayout: "on" },
  render: () => (
    <Dialog open fullWidth slotProps={{ paper: { "aria-label": "Formulaire" } }}>
      <DialogContent>
        <CompoundFieldsDemo />
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    const form = await page.findByRole("dialog", { name: "Formulaire" });

    const modal = await openModal(form, selectField(form));
    await modal.tap(/^Vêtements/);
    await modal.tapAround();

    await expectModalClosed(form);
    await expect(page.getByRole("dialog", { name: "Formulaire" })).toBeVisible();
    await expect(selectField(form)).toHaveTextContent("Vêtements");

    const reopened = await openModal(form, subcategoryField(form));
    await userEvent.keyboard("{Escape}");
    await expectModalClosed(form);
    await expect(reopened.element).not.toBeInTheDocument();
    await expect(page.getByRole("dialog", { name: "Formulaire" })).toBeVisible();
  },
};
