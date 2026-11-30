import { Grid } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useForm } from "react-hook-form";
import { expect, waitFor } from "storybook/test";

import type { CategoryModel } from "../../interfaces/Models";
import { realCategoryTree } from "../../stories/fixtures/realCategoryTree";
import {
  expectModalClosed,
  openModal,
  selectField,
} from "../../stories/touchCategoryPicker";
import { CategoryPickerDialog } from "./CategoryPickerDialog";
import { FormCategorySelect, FormCategorySubcategoryFields } from "./FormBase";

const VIEWPORTS = {
  kiosk: { name: "Kiosque 1280×800", width: 1280, height: 800 },
  tabletPortrait: { name: "Tablette portrait 768×1024", width: 768, height: 1024 },
} as const;

/**
 * Every shape the modal takes in the app: a filter bar, with its extra « Toutes les catégories »
 * card, and form fields where the Subcategory is optional, with its extra « Aucune » card.
 */
function PickerDemo({ categories }: { categories: CategoryModel[] }) {
  const form = useForm<{ filter_id: number | ""; category_id: number | ""; subcategory_id: number | "" }>({
    defaultValues: { filter_id: "", category_id: "", subcategory_id: "" },
  });
  return (
    <Grid container spacing={2}>
      <Grid size={12}>
        <FormCategorySelect
          control={form.control}
          name="filter_id"
          label="Filtre"
          categories={categories}
          emptyOption={{ value: "", label: "Toutes les catégories", isChoice: true }}
        />
      </Grid>
      <FormCategorySubcategoryFields
        control={form.control}
        setValue={form.setValue}
        categories={categories}
        subcategoryOptional
      />
    </Grid>
  );
}

/** What does not fit in the modal. Empty lists and no scrolling: every card is on screen at once. */
const measureModal = (modal: HTMLElement) => {
  const view = modal.ownerDocument.defaultView;
  const content = modal.querySelector(".MuiDialogContent-root");
  if (!view || !content) throw new Error("not the category modal");

  const scrolling = [modal, ...modal.querySelectorAll<HTMLElement>("*")].filter((element) => {
    const { overflowX, overflowY } = view.getComputedStyle(element);
    const scrolls = (overflow: string) => overflow === "auto" || overflow === "scroll";
    return (
      (scrolls(overflowY) && element.scrollHeight > element.clientHeight) ||
      (scrolls(overflowX) && element.scrollWidth > element.clientWidth)
    );
  });

  const box = content.getBoundingClientRect();
  const cards = [...modal.querySelectorAll<HTMLElement>("[aria-pressed]")];
  const offScreen = cards.filter((card) => {
    const rect = card.getBoundingClientRect();
    return (
      rect.top < Math.max(box.top, 0) ||
      rect.bottom > Math.min(box.bottom, view.innerHeight) ||
      rect.left < Math.max(box.left, 0) ||
      rect.right > Math.min(box.right, view.innerWidth)
    );
  });

  // A word wider than its card spills out of it without any scrollbar.
  const spilling = cards.filter((card) =>
    [...card.querySelectorAll("p")].some((text) => text.scrollWidth > text.clientWidth),
  );

  const names = (elements: Element[]) => elements.map((element) => element.textContent);
  return { content, cards, scrolling, offScreen: names(offScreen), spilling: names(spilling) };
};

const expectAllOnScreen = async (modal: HTMLElement) => {
  const { scrolling, offScreen, spilling } = measureModal(modal);
  await expect(scrolling).toHaveLength(0);
  await expect(offScreen).toEqual([]);
  await expect(spilling).toEqual([]);
};

const expectViewport = async (
  canvasElement: HTMLElement,
  { width, height }: (typeof VIEWPORTS)[keyof typeof VIEWPORTS],
) => {
  const view = canvasElement.ownerDocument.defaultView;
  await expect([view?.innerWidth, view?.innerHeight]).toEqual([width, height]);
};

const WITH_SUBCATEGORIES = realCategoryTree.flatMap(({ name, subcategories }) =>
  subcategories?.length ? [{ name, subcategories }] : [],
);

/** Opens the filter's cards, then the form's, then every Subcategory step, measuring each. */
const expectEveryStepToFit = async (canvasElement: HTMLElement) => {
  const filter = await openModal(canvasElement, selectField(canvasElement, /^Filtre/));
  await expect(filter.cardCount()).toBe(17);
  await expectAllOnScreen(filter.element);
  await filter.tap("Fermer");
  await expectModalClosed(canvasElement);

  const modal = await openModal(canvasElement, selectField(canvasElement));
  await expect(modal.cardCount()).toBe(16);
  await expectAllOnScreen(modal.element);

  for (const { name, subcategories } of WITH_SUBCATEGORIES) {
    await modal.tap(new RegExp(`^${name} \\d`));
    await expect(modal.cardCount()).toBe(subcategories.length + 1);
    await expectAllOnScreen(modal.element);
    await modal.tap("Retour aux catégories");
  }
};

const meta = {
  title: "Forms/CategoryPickerDialog",
  component: CategoryPickerDialog,
  parameters: {
    layout: "padded",
    viewport: {
      options: Object.fromEntries(
        Object.entries(VIEWPORTS).map(([key, { name, width, height }]) => [
          key,
          { name, styles: { width: `${width}px`, height: `${height}px` } },
        ]),
      ),
    },
    docs: {
      description: {
        component:
          "Touch mode card modal behind the Catégorie and Sous-catégorie fields, shown here with the real 16-Category tree. It must not scroll at the kiosk size nor in tablet portrait.",
      },
    },
  },
  args: {
    open: false,
    step: "category",
    categories: realCategoryTree,
    categoryId: "",
    onStepChange: () => {},
    onClose: () => {},
    onPickCategory: () => {},
  },
  render: ({ categories }) => <PickerDemo categories={categories} />,
} satisfies Meta<typeof CategoryPickerDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const RealTreeKiosk: Story = {
  globals: { touchLayout: "on", viewport: { value: "kiosk" } },
  play: async ({ canvasElement }) => {
    await expectViewport(canvasElement, VIEWPORTS.kiosk);
    await expectEveryStepToFit(canvasElement);
  },
};

export const RealTreeTabletPortrait: Story = {
  globals: { touchLayout: "on", viewport: { value: "tabletPortrait" } },
  play: async ({ canvasElement }) => {
    await expectViewport(canvasElement, VIEWPORTS.tabletPortrait);
    await expectEveryStepToFit(canvasElement);
  },
};

/** Past what fits, the modal scrolls: every card stays reachable. */
export const OutgrownTreeScrolls: Story = {
  globals: { touchLayout: "on", viewport: { value: "kiosk" } },
  args: {
    categories: [0, 1000, 2000].flatMap((offset) =>
      realCategoryTree.map((category) => ({
        ...category,
        id: category.id + offset,
        name: offset ? `${category.name} (${offset / 1000})` : category.name,
      })),
    ),
  },
  play: async ({ canvasElement }) => {
    await expectViewport(canvasElement, VIEWPORTS.kiosk);
    const modal = await openModal(canvasElement, selectField(canvasElement));
    const { content, cards, scrolling, offScreen } = measureModal(modal.element);
    await expect(cards).toHaveLength(48);
    await expect(scrolling).toEqual([content]);
    await expect(offScreen).not.toEqual([]);

    const last = cards[cards.length - 1];
    last.scrollIntoView({ block: "nearest" });
    await waitFor(() =>
      // 1px of leeway: scroll offsets are rounded, card positions are not.
      expect(last.getBoundingClientRect().bottom).toBeLessThan(
        content.getBoundingClientRect().bottom + 1,
      ),
    );
    // The header stays put, so the modal can still be closed.
    await waitFor(() => expect(modal.title()).toBeVisible());
    await expect(modal.title().getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
    await modal.tap("Fermer");
    await expectModalClosed(canvasElement);
  },
};
