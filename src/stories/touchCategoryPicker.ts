/** Drives the touch mode category modal from story play tests. */
import { expect, userEvent, waitFor, within } from "storybook/test";

import type { CategoryModel } from "../interfaces/Models";

/**
 * The Catégorie or Sous-catégorie field. The MUI Select's combobox is named by its label then its
 * value, e.g. « Catégorie Vêtements ». `hidden`: the field is also read behind the open modal, which
 * hides the page from role queries.
 */
export const selectField = (canvasElement: HTMLElement, name: RegExp = /^Catégorie/) =>
  within(canvasElement).getByRole("combobox", { name, hidden: true });

export const subcategoryField = (canvasElement: HTMLElement) =>
  selectField(canvasElement, /^Sous-catégorie/);

const body = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

/** The queries the stories need on an open modal. */
const modalQueries = (element: HTMLElement) => {
  const queries = within(element);

  return {
    element,
    title: () => queries.getByRole("heading"),
    card: (name: string | RegExp) => queries.getByRole("button", { name }),
    tap: (name: string | RegExp) => userEvent.click(queries.getByRole("button", { name })),
    button: (name: string) => queries.queryByRole("button", { name }),
    cards: () => [...element.querySelectorAll<HTMLElement>("[aria-pressed]")],
    cardCount: () => element.querySelectorAll("[aria-pressed]").length,
  };
};

/** The modal, once a tap or a key press has opened it. */
export const findModal = async (canvasElement: HTMLElement) =>
  modalQueries(await body(canvasElement).findByRole("dialog", { name: /^Catégorie/ }));

/** Taps a field and returns the modal it opens. */
export const openModal = async (canvasElement: HTMLElement, field: HTMLElement) => {
  await userEvent.click(field);
  return findModal(canvasElement);
};

/** Waits out the fade: until then the page behind the modal stays hidden from role queries. */
export const expectModalClosed = (canvasElement: HTMLElement) =>
  waitFor(() =>
    expect(
      body(canvasElement).queryByRole("dialog", { name: /^Catégorie/, hidden: true }),
    ).not.toBeInTheDocument(),
  );

/**
 * For a form that requires a Subcategory: neither step offers an empty card (not even for the
 * Category field's placeholder), and closing without a Subcategory is refused on submit.
 * The first Category of the tree must have Subcategories.
 */
export const expectSubcategoryRequired = async (
  canvasElement: HTMLElement,
  { categories, submit, error }: { categories: CategoryModel[]; submit: string; error: string },
) => {
  const [first] = categories;
  const modal = await openModal(canvasElement, selectField(canvasElement));
  await expect(modal.cardCount()).toBe(categories.length);

  await modal.tap(new RegExp(`^${first.name}`));
  await expect(modal.cardCount()).toBe(first.subcategories?.length);

  await modal.tap("Fermer");
  await expectModalClosed(canvasElement);
  await userEvent.click(within(canvasElement).getByRole("button", { name: submit }));
  await expect(await within(canvasElement).findByText(error)).toBeVisible();
};

/**
 * A filter bar has Catégorie only: one card per top-level Category plus the dashed « all » card,
 * and picking any of them closes the modal. The first Category of the tree must have Subcategories.
 */
export const expectCategoryFilter = async (
  canvasElement: HTMLElement,
  { categories, allLabel }: { categories: CategoryModel[]; allLabel: string },
) => {
  const [first] = categories;
  const all = new RegExp(`^${allLabel}$`);
  const withName = new RegExp(`^${first.name}`);

  const modal = await openModal(canvasElement, selectField(canvasElement));
  await expect(modal.cardCount()).toBe(categories.length + 1);
  await expect(modal.card(all)).toHaveStyle({ borderStyle: "dashed" });
  await expect(modal.card(all)).toHaveAttribute("aria-pressed", "true");
  await expect(modal.card(withName)).toHaveStyle({ borderStyle: "solid" });

  await modal.tap(withName);
  await expectModalClosed(canvasElement);
  await expect(selectField(canvasElement)).toHaveTextContent(first.name);

  const reopened = await openModal(canvasElement, selectField(canvasElement));
  await expect(reopened.card(withName)).toHaveAttribute("aria-pressed", "true");
  await reopened.tap(all);
  await expectModalClosed(canvasElement);
  await expect(selectField(canvasElement)).toHaveTextContent(allLabel);
};
