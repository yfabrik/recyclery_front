import type { ArrivalListItemDto } from "@recyclerie/api/responses/arrivals";

export const LABELLED_ARRIVAL_DELETE_TOOLTIP =
  "Arrivage étiqueté : supprimez d'abord ses articles";
export const DELETE_WINDOW_PASSED_TOOLTIP =
  "Suppression impossible : délai de 30 minutes dépassé ou arrivage d'un autre utilisateur";

/** Tooltip of the delete button: why it is disabled, or null when it is enabled. */
export const arrivalDeleteTooltip = (
  arrival: Pick<ArrivalListItemDto, "is_deletable" | "labeled_item_count">,
): string | null => {
  if (arrival.is_deletable) return null;
  if (arrival.labeled_item_count > 0) return LABELLED_ARRIVAL_DELETE_TOOLTIP;
  return DELETE_WINDOW_PASSED_TOOLTIP;
};
