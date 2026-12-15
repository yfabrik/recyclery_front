import type { ArrivalWithLabelStateDto } from "@recyclerie/api/responses/arrivals";
import { isLabelledArrival } from "../services/arrivalLabelling";

export const LABELLED_ARRIVAL_DELETE_TOOLTIP =
  "Arrivage étiqueté : supprimez d'abord ses articles";
/** Not labelled but still not deletable: the 30 minutes have passed, or someone else recorded it. */
export const ARRIVAL_NOT_DELETABLE_TOOLTIP =
  "Suppression impossible : délai de 30 minutes dépassé ou arrivage d'un autre utilisateur";

/** Tooltip of the delete button: why it is disabled, or null when it is enabled. */
export const arrivalDeleteTooltip = (
  arrival: Pick<ArrivalWithLabelStateDto, "is_deletable" | "labeled_item_count">,
): string | null => {
  if (arrival.is_deletable) return null;
  if (isLabelledArrival(arrival)) return LABELLED_ARRIVAL_DELETE_TOOLTIP;
  return ARRIVAL_NOT_DELETABLE_TOOLTIP;
};
