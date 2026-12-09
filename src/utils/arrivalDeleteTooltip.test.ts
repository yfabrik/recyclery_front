import { describe, expect, it } from "vitest";
import {
  arrivalDeleteTooltip,
  ARRIVAL_NOT_DELETABLE_TOOLTIP,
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

  it("says the window has passed or the arrival is someone else's when unlabelled", () => {
    expect(
      arrivalDeleteTooltip({ is_deletable: false, labeled_item_count: 0 }),
    ).toBe(ARRIVAL_NOT_DELETABLE_TOOLTIP);
  });
});
