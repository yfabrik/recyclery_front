import { useEffect } from "react";
import type {
  FieldValues,
  Path,
  PathValue,
  UseFormReturn,
} from "react-hook-form";
import type { CategoryModel } from "../interfaces/Models";

type CategoryDefaultsForm<TFieldValues extends FieldValues> = Pick<
  UseFormReturn<TFieldValues>,
  "getFieldState" | "setValue"
>;

type UseCategoryItemDefaultsOptions<TFieldValues extends FieldValues> = {
  form: CategoryDefaultsForm<TFieldValues>;
  categories: CategoryModel[];
  categoryId: unknown;
  subcategoryId: unknown;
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
  categoryId: unknown;
  subcategoryId: unknown;
  priceDirty: boolean;
  weightDirty: boolean;
  applyWeight?: boolean;
}) => {
  const category = categories.find((c) => c.id == categoryId);
  const subcategory = category?.subcategories?.find(
    (c) => c.id == subcategoryId,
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

export const useCategoryItemDefaults = <TFieldValues extends FieldValues>({
  form,
  categories,
  categoryId,
  subcategoryId,
  skipWhenPrefilled = false,
  prefilledPrice,
  prefilledWeight,
  applyWeight = true,
  onDefaults,
}: UseCategoryItemDefaultsOptions<TFieldValues>) => {
  useEffect(() => {
    if (skipWhenPrefilled && prefilledPrice && prefilledWeight) {
      return;
    }

    const priceField = "price" as Path<TFieldValues>;
    const weightField = "weight" as Path<TFieldValues>;

    const defaults = categoryItemDefaults({
      categories,
      categoryId,
      subcategoryId,
      priceDirty: form.getFieldState(priceField).isDirty,
      weightDirty: form.getFieldState(weightField).isDirty,
      applyWeight,
    });
    if (!defaults) return;

    if (defaults.price !== undefined) {
      form.setValue(
        priceField,
        defaults.price as PathValue<TFieldValues, Path<TFieldValues>>,
      );
    }
    if (defaults.weight !== undefined) {
      form.setValue(
        weightField,
        defaults.weight as PathValue<TFieldValues, Path<TFieldValues>>,
      );
    }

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
