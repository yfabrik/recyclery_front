import { Grid } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useForm } from "react-hook-form";
import { expect, waitFor, within } from "storybook/test";

import type { CardLook } from "../../contexts/TouchLayoutContext";
import type { CategoryModel } from "../../interfaces/Models";
import { realCategoryTree } from "../../stories/fixtures/realCategoryTree";
import {
  expectModalClosed,
  openModal,
  selectField,
  subcategoryField,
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

/** Whether a line break cuts a word of this text in two. A break after a hyphen is a normal one. */
const splitsAWord = (text: Element) => {
  const node = text.firstChild;
  if (!node) return false;
  return [...(node.textContent ?? "").matchAll(/[^\s-]+-?/g)].some((word) => {
    const range = text.ownerDocument.createRange();
    range.setStart(node, word.index);
    range.setEnd(node, word.index + word[0].length);
    return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
  });
};

/** The boxes of what a card shows: each line of its texts, and each of its icons. */
const contentBoxes = (card: HTMLElement) => [
  ...[...card.querySelectorAll("p")].flatMap((text) => {
    const range = text.ownerDocument.createRange();
    range.selectNodeContents(text);
    return [...range.getClientRects()];
  }),
  ...[...card.querySelectorAll("svg")].map((icon) => icon.getBoundingClientRect()),
];

/** Whether something in a card reaches into one of its rounded corners, past the inner curve. */
const runsIntoACorner = (card: HTMLElement) => {
  const style = getComputedStyle(card);
  const radius = Number.parseFloat(style.borderTopLeftRadius);
  const curve = radius - Number.parseFloat(style.borderTopWidth);
  const outer = card.getBoundingClientRect();
  return contentBoxes(card).some((box) => {
    // How far the box stays from each side of the card.
    const sides = [box.left - outer.left, outer.right - box.right];
    const ends = [box.top - outer.top, outer.bottom - box.bottom];
    return sides.some((x) =>
      ends.some((y) => x < radius && y < radius && Math.hypot(radius - x, radius - y) > curve),
    );
  });
};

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

  const split = cards.filter((card) => [...card.querySelectorAll("p")].some(splitsAWord));

  const cornered = cards.filter(runsIntoACorner);

  const names = (elements: Element[]) => elements.map((element) => element.textContent);
  return {
    content,
    cards,
    scrolling,
    offScreen: names(offScreen),
    spilling: names(spilling),
    split: names(split),
    cornered: names(cornered),
  };
};

const expectAllOnScreen = async (modal: HTMLElement) => {
  const { scrolling, offScreen, spilling, split, cornered } = measureModal(modal);
  await expect(scrolling).toHaveLength(0);
  await expect(offScreen).toEqual([]);
  await expect(spilling).toEqual([]);
  await expect(split).toEqual([]);
  await expect(cornered).toEqual([]);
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

/**
 * The marks a Category with Subcategories carries in each look: a count on a vertical card, a chevron
 * on a tile. Checked in the measurements, so that they cannot pass on the wrong look.
 */
const SUBCATEGORY_HINTS = {
  cards: { counts: WITH_SUBCATEGORIES.length, chevrons: 0 },
  tiles: { counts: 0, chevrons: WITH_SUBCATEGORIES.length },
} as const satisfies Record<CardLook, { counts: number; chevrons: number }>;

const expectLook = async (modal: HTMLElement, look: CardLook) => {
  const queries = within(modal);
  await expect({
    counts: queries.queryAllByText(/sous-catégories?$/).length,
    chevrons: queries.queryAllByTestId("ChevronRightIcon").length,
  }).toEqual(SUBCATEGORY_HINTS[look]);
};

/** Opens the filter's cards, then the form's, then every Subcategory step, measuring each. */
const expectEveryStepToFit = async (canvasElement: HTMLElement, look: CardLook) => {
  const filter = await openModal(canvasElement, selectField(canvasElement, /^Filtre/));
  await expect(filter.cardCount()).toBe(17);
  await expectLook(filter.element, look);
  await expectAllOnScreen(filter.element);
  await filter.tap("Fermer");
  await expectModalClosed(canvasElement);

  const modal = await openModal(canvasElement, selectField(canvasElement));
  await expect(modal.cardCount()).toBe(16);
  await expectLook(modal.element, look);
  await expectAllOnScreen(modal.element);

  for (const { name, subcategories } of WITH_SUBCATEGORIES) {
    // A vertical card is named « Vêtements 8 sous-catégories », a tile « Vêtements ».
    await modal.tap(new RegExp(`^${name}( \\d|$)`));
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
          "Touch mode card modal behind the Catégorie and Sous-catégorie fields, shown here with the real 16-Category tree. It has two looks, « Cartes » and « Tuiles ». With either, it must not scroll at the kiosk size nor in tablet portrait.",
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

/** The marks a card carries beside its category icon. */
const marks = (card: HTMLElement) => [
  ...(within(card).queryByTestId("CheckCircleIcon") ? ["check"] : []),
  ...(within(card).queryByTestId("ChevronRightIcon") ? ["chevron"] : []),
];

/** The category icon and the name of a card. */
const cardParts = (card: HTMLElement) => {
  const icon = card.querySelector("svg");
  const name = card.querySelector("p");
  if (!icon || !name) throw new Error(`not a card with an icon and a name: ${card.textContent}`);
  return { icon: icon.getBoundingClientRect(), name: name.getBoundingClientRect() };
};

/** Opens the form's Category cards at the kiosk size, to look at the Vêtements one. */
const openAtClothes = async (canvasElement: HTMLElement) => {
  await expectViewport(canvasElement, VIEWPORTS.kiosk);
  const modal = await openModal(canvasElement, selectField(canvasElement));
  const clothes = modal.card(/^Vêtements/);
  return { modal, clothes, parts: cardParts(clothes) };
};

/** Picks Femme under the open Vêtements, then reopens its step, where Femme is the current value. */
const pickWomenAndReopen = async (
  canvasElement: HTMLElement,
  modal: Awaited<ReturnType<typeof openModal>>,
) => {
  await modal.tap("Femme");
  await expectModalClosed(canvasElement);
  const reopened = await openModal(canvasElement, subcategoryField(canvasElement));
  await expect(marks(reopened.card(/^Femme/))).toEqual(["check"]);
  return reopened;
};

/** « Cartes », the default look. The story leaves the modal open. */
export const CartesLook: Story = {
  globals: { touchLayout: "on", cardLook: "cards", viewport: { value: "kiosk" } },
  play: async ({ canvasElement }) => {
    const { modal, clothes, parts } = await openAtClothes(canvasElement);

    // A vertical card: icon on top, then the name, then the Subcategory count.
    await expect(clothes).toHaveAccessibleName("Vêtements 8 sous-catégories");
    const { icon, name } = parts;
    await expect(icon.bottom).toBeLessThanOrEqual(name.top);
    const boxes = modal.cards().map((card) => card.getBoundingClientRect());
    const lowest = Math.min(...boxes.map((box) => box.height));
    await expect(lowest).toBeGreaterThanOrEqual(108);
    await expect(lowest).toBeLessThan(120);
    await expect(Math.min(...boxes.map((box) => box.width))).toBeGreaterThanOrEqual(150);
    await expect(marks(clothes)).toEqual([]);

    await modal.tap(/^Vêtements/);
    const reopened = await pickWomenAndReopen(canvasElement, modal);
    await expectAllOnScreen(reopened.element);
    await reopened.tap("Retour aux catégories");
    await expect(marks(reopened.card(/^Vêtements/))).toEqual(["check"]);
    await expectAllOnScreen(reopened.element);
  },
};

/** « Tuiles ». The story leaves the modal open. */
export const TuilesLook: Story = {
  globals: { touchLayout: "on", cardLook: "tiles", viewport: { value: "kiosk" } },
  play: async ({ canvasElement }) => {
    const { modal, clothes, parts } = await openAtClothes(canvasElement);

    // A horizontal tile: icon on the left, name beside it, no Subcategory count.
    await expect(clothes).toHaveAccessibleName("Vêtements");
    const { icon, name } = parts;
    await expect(icon.right).toBeLessThan(name.left);
    await expect(icon.top).toBeLessThan(name.bottom);
    await expect(icon.bottom).toBeGreaterThan(name.top);
    await expect(measureModal(modal.element).split).toEqual([]);
    for (const card of modal.cards()) {
      await expect(card.getBoundingClientRect().height).toBe(72);
      await expect(card.getBoundingClientRect().width).toBeGreaterThanOrEqual(180);
    }

    // A chevron only on the Categories that have Subcategories.
    await expect(marks(clothes)).toEqual(["chevron"]);
    await expect(marks(modal.card(/^Chaussures/))).toEqual([]);

    // Subcategory tiles carry no chevron, and long names wrap.
    await modal.tap("Vêtements");
    await expect(marks(modal.card(/^Femme/))).toEqual([]);
    const long = modal.card(/^Haut \(pull/);
    await expect(cardParts(long).name.height).toBeGreaterThan(cardParts(modal.card(/^Femme/)).name.height);
    await expect(long.getBoundingClientRect().height).toBeGreaterThanOrEqual(72);

    // The current values are checked.
    const reopened = await pickWomenAndReopen(canvasElement, modal);
    await expect(marks(reopened.card(/^Enfant/))).toEqual([]);
    await expect(measureModal(reopened.element).cornered).toEqual([]);
    await reopened.tap("Retour aux catégories");
    await expect(marks(reopened.card(/^Vêtements/))).toEqual(["check", "chevron"]);
    await expect(marks(reopened.card(/^Mobilier/))).toEqual(["chevron"]);
    await expect(measureModal(reopened.element).cornered).toEqual([]);
  },
};

export const RealTreeKiosk: Story = {
  globals: { touchLayout: "on", viewport: { value: "kiosk" } },
  play: async ({ canvasElement }) => {
    await expectViewport(canvasElement, VIEWPORTS.kiosk);
    await expectEveryStepToFit(canvasElement, "cards");
  },
};

export const RealTreeTabletPortrait: Story = {
  globals: { touchLayout: "on", viewport: { value: "tabletPortrait" } },
  play: async ({ canvasElement }) => {
    await expectViewport(canvasElement, VIEWPORTS.tabletPortrait);
    await expectEveryStepToFit(canvasElement, "cards");
  },
};

export const RealTreeKioskTuiles: Story = {
  globals: { touchLayout: "on", cardLook: "tiles", viewport: { value: "kiosk" } },
  play: async ({ canvasElement }) => {
    await expectViewport(canvasElement, VIEWPORTS.kiosk);
    await expectEveryStepToFit(canvasElement, "tiles");
  },
};

export const RealTreeTabletPortraitTuiles: Story = {
  globals: { touchLayout: "on", cardLook: "tiles", viewport: { value: "tabletPortrait" } },
  play: async ({ canvasElement }) => {
    await expectViewport(canvasElement, VIEWPORTS.tabletPortrait);
    await expectEveryStepToFit(canvasElement, "tiles");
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
