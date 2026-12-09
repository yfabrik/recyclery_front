import type { CategoryModel, LabeledItemModel } from "../interfaces/Models";

/**
 * Fills in the Category and Subcategory a Label shows when the API response
 * left them out, from the already loaded `categories`. Mutates and returns `items`.
 */
export const attachPrintCategories = <T extends LabeledItemModel>(
  items: T[],
  categories: CategoryModel[] | undefined,
): T[] => {
  for (const item of items) {
    if (!item.category && item.category_id && categories) {
      const cat = categories.find((c) => c.id === item.category_id);
      if (cat) item.category = cat;
    }
    if (
      item.subcategory_id != null &&
      !item.subcategory &&
      item.category?.subcategories
    ) {
      const sub = item.category.subcategories.find(
        (c) => c.id === item.subcategory_id,
      );
      if (sub) item.subcategory = sub;
    }
  }
  return items;
};
