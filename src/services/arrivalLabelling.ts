import {
  maxQuantityForWeight,
  splitArrivalWeight,
} from "@recyclerie/api/domain/arrivalWeightSplit";
import type { ArrivalListItemDto } from "@recyclerie/api/responses/arrivals";
import type { CategoryModel } from "../interfaces/Models";
import type { ArrivalQuery } from "./api/arrival";
import { toIsoDate } from "./dateService";
import type { LabeledItemFormValues } from "./schema/item";

const kgFormat = new Intl.NumberFormat("fr-FR", {
  style: "unit",
  unit: "kilogram",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** A weight to the hundredth, as the labelling dialog shows it ("12,50 kg"). */
export const formatKg = (kg: number) => kgFormat.format(kg);

/** How many Labeled items an Arrival of `totalKg` can be labelled into (at least 1, so the field stays usable). */
export const labelQuantityMax = (totalKg: number) =>
  Math.max(1, maxQuantityForWeight(totalKg));

/** The quantity field as the form holds it: `FormNumber` leaves `""` while the input is empty. */
export type QuantityFieldValue = LabeledItemFormValues["quantity"] | "";

/**
 * The weight each Labeled item gets when `totalKg` is shared by `quantity`
 * items, as the server will write it: "4,17 kg", or "4,17 kg (dernier : 4,16 kg)"
 * when the last item takes a different remainder. `null` while the quantity
 * cannot be split (empty, not whole, above the maximum).
 */
export const weightPerItemText = (
  totalKg: number,
  quantity: QuantityFieldValue,
): string | null => {
  if (quantity === undefined || quantity === "") return null;
  let weights: number[];
  try {
    weights = splitArrivalWeight(totalKg, quantity);
  } catch {
    return null;
  }
  const first = weights[0];
  const last = weights[weights.length - 1];
  return first === last
    ? formatKg(first)
    : `${formatKg(first)} (dernier : ${formatKg(last)})`;
};

/**
 * "Arrivages du jour": the caller's own arrivals created on the (Paris) day of
 * `now`. The server lists them newest first.
 */
export const arrivalsOfTheDayQuery = (now: Date): ArrivalQuery => {
  const today = toIsoDate(now);
  return { mine: true, created_from: today, created_to: today };
};

/** A Labelled arrival has at least one linked Labeled item and cannot be labelled again. */
export const isLabelledArrival = (arrival: Pick<ArrivalListItemDto, "labeled_item_count">) =>
  arrival.labeled_item_count > 0;

/**
 * The labelling form starts from the Arrival's Category and Subcategory when
 * the sales Categories have them (they may differ from arrival Categories);
 * otherwise it leaves the field empty for the user to choose. The price is
 * left out so the chosen Category's default fills it.
 */
export const labelFormDefaults = (
  arrival: Pick<ArrivalListItemDto, "category_id" | "subcategory_id">,
  sellCategories: CategoryModel[],
): Pick<LabeledItemFormValues, "category_id" | "subcategory_id"> => {
  const category = sellCategories.find((c) => c.id === arrival.category_id);
  if (!category) return { category_id: "", subcategory_id: "" };
  const subcategory = category.subcategories?.find(
    (s) => s.id === arrival.subcategory_id,
  );
  return { category_id: category.id, subcategory_id: subcategory?.id ?? "" };
};
