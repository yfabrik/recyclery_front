import { describe, expect, it } from "vitest";
import {
  arrivalDeleteTooltip,
  DELETE_WINDOW_PASSED_TOOLTIP,
  LABELLED_ARRIVAL_DELETE_TOOLTIP,
} from "./arrivalDeleteTooltip";

describe("arrivalDeleteTooltip", () => {
  it("has no tooltip when the arrival is deletable", () => {
    expect(
      arrivalDeleteTooltip({ is_deletable: true, labeled_item_count: 0 }),
    ).toBeNull();
  });

  it("asks to delete the items first for a labelled arrival", () => {
    expect(
      arrivalDeleteTooltip({ is_deletable: false, labeled_item_count: 3 }),
    ).toBe(LABELLED_ARRIVAL_DELETE_TOOLTIP);
  });

  it("says the delete window has passed for an unlabelled arrival", () => {
    expect(
      arrivalDeleteTooltip({ is_deletable: false, labeled_item_count: 0 }),
    ).toBe(DELETE_WINDOW_PASSED_TOOLTIP);
  });
});
