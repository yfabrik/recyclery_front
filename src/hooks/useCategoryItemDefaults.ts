import { useEffect } from "react";
import type { CategoryModel } from "../interfaces/Models";
import type { LabeledItemFormValues } from "../services/schema/item";

type CategoryId = LabeledItemFormValues["category_id"];
type SubcategoryId = LabeledItemFormValues["subcategory_id"];

/**
 * The part of a react-hook-form `form` the hook uses, narrowed to the two
 * fields it fills. Any form whose `price` and `weight` accept a number fits
 * (Labels page, labelling dialog, manual POS item), with no `Path` cast.
 */
type CategoryDefaultsForm = {
  getFieldState: (name: "price" | "weight") => { isDirty: boolean };
  setValue: (name: "price" | "weight", value: number) => void;
};

type UseCategoryItemDefaultsOptions = {
  form: CategoryDefaultsForm;
  categories: CategoryModel[];
  categoryId: CategoryId;
  subcategoryId: SubcategoryId;
  skipWhenPrefilled?: boolean;
  prefilledPrice?: number;
  prefilledWeight?: number;
  /** `false` leaves the weight alone (it comes from elsewhere, e.g. an Arrival). Default `true`. */
  applyWeight?: boolean;
  onDefaults?: (ctx: {
    category: CategoryModel | undefined;
    subcategory: CategoryModel | undefined;
    source: CategoryModel | undefined;
  }) => void;
};

/**
 * The values the chosen Category (or its Subcategory, which wins) gives an
 * item's price and weight. A field is left `undefined` when the user already
 * changed it (`dirty`), and the weight also when `applyWeight` is false.
 * `null` when no Category is chosen.
 */
export const categoryItemDefaults = ({
  categories,
  categoryId,
  subcategoryId,
  priceDirty,
  weightDirty,
  applyWeight = true,
}: {
  categories: CategoryModel[];
  categoryId: CategoryId;
  subcategoryId: SubcategoryId;
  priceDirty: boolean;
  weightDirty: boolean;
  applyWeight?: boolean;
}) => {
  const category = categories.find((c) => c.id === categoryId);
  const subcategory = category?.subcategories?.find(
    (c) => c.id === subcategoryId,
  );
  const source = subcategory ?? category;
  if (!source) return null;
  return {
    category,
    subcategory,
    source,
    price: priceDirty ? undefined : (source.defaultPrice ?? 0),
    weight:
      weightDirty || !applyWeight ? undefined : (source.defaultWeight ?? 0),
  };
};

export const useCategoryItemDefaults = ({
  form,
  categories,
  categoryId,
  subcategoryId,
  skipWhenPrefilled = false,
  prefilledPrice,
  prefilledWeight,
  applyWeight = true,
  onDefaults,
}: UseCategoryItemDefaultsOptions) => {
  useEffect(() => {
    if (skipWhenPrefilled && prefilledPrice && prefilledWeight) {
      return;
    }

    const defaults = categoryItemDefaults({
      categories,
      categoryId,
      subcategoryId,
      priceDirty: form.getFieldState("price").isDirty,
      weightDirty: form.getFieldState("weight").isDirty,
      applyWeight,
    });
    if (!defaults) return;

    if (defaults.price !== undefined) form.setValue("price", defaults.price);
    if (defaults.weight !== undefined) form.setValue("weight", defaults.weight);

    onDefaults?.(defaults);
  }, [
    categoryId,
    subcategoryId,
    categories,
    form,
    skipWhenPrefilled,
    prefilledPrice,
    prefilledWeight,
    applyWeight,
    onDefaults,
  ]);
};
