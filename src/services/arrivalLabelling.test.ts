import { describe, expect, it } from "vitest";
import type { CategoryModel } from "../interfaces/Models";
import {
  arrivalsOfTheDayQuery,
  formatKg,
  isLabelledArrival,
  labelFormDefaults,
  labelQuantityMax,
  labeledItemWeightText,
} from "./arrivalLabelling";

// Intl puts a no-break space before the unit; compare on plain spaces.
const plain = (text: string | null) => text?.replace(/\s/g, " ") ?? null;

describe("labeledItemWeightText", () => {
  it("shows one weight when the split is even", () => {
    expect(plain(labeledItemWeightText(12, 3))).toBe("4,00 kg");
    expect(plain(labeledItemWeightText(12.5, 1))).toBe("12,50 kg");
  });

  it("shows the last item's weight when it takes a different remainder", () => {
    expect(plain(labeledItemWeightText(12.5, 3))).toBe("4,17 kg (dernier : 4,16 kg)");
  });

  it("follows the quantity", () => {
    expect(plain(labeledItemWeightText(10, 2))).toBe("5,00 kg");
    expect(plain(labeledItemWeightText(10, 4))).toBe("2,50 kg");
  });

  it("is null while the quantity cannot be split", () => {
    expect(labeledItemWeightText(12.5, "")).toBeNull();
    expect(labeledItemWeightText(12.5, 0)).toBeNull();
    expect(labeledItemWeightText(12.5, 2.5)).toBeNull();
    expect(labeledItemWeightText(0.05, 6)).toBeNull();
  });
});

describe("labelQuantityMax", () => {
  it("is 100 for a heavy Arrival", () => {
    expect(labelQuantityMax(40)).toBe(100);
  });

  it("keeps every item at 0.01 kg or more", () => {
    expect(labelQuantityMax(0.05)).toBe(5);
  });

  it("never drops below 1", () => {
    expect(labelQuantityMax(0)).toBe(1);
  });
});

describe("formatKg", () => {
  it("shows two decimals", () => {
    expect(plain(formatKg(12.5))).toBe("12,50 kg");
  });
});

describe("arrivalsOfTheDayQuery", () => {
  it("asks for the caller's own arrivals created that day", () => {
    expect(arrivalsOfTheDayQuery(new Date("2026-12-09T10:00:00Z"))).toEqual({
      mine: true,
      created_from: "2026-12-09",
      created_to: "2026-12-09",
    });
  });
});

describe("isLabelledArrival", () => {
  it("is true once one Labeled item is linked", () => {
    expect(isLabelledArrival({ labeled_item_count: 0 })).toBe(false);
    expect(isLabelledArrival({ labeled_item_count: 3 })).toBe(true);
  });
});

describe("labelFormDefaults", () => {
  const categories = [
    { id: 1, name: "Meubles", subcategories: [{ id: 11, name: "Chaises" }] },
  ] as CategoryModel[];

  it("prefills the Arrival's Category and Subcategory", () => {
    expect(
      labelFormDefaults({ category_id: 1, subcategory_id: 11 }, categories),
    ).toEqual({ category_id: 1, subcategory_id: 11 });
  });

  it("leaves the Subcategory empty when the sales Category does not have it", () => {
    expect(
      labelFormDefaults({ category_id: 1, subcategory_id: 99 }, categories),
    ).toEqual({ category_id: 1, subcategory_id: "" });
  });

  it("leaves both empty when the Category is not a sales Category", () => {
    expect(
      labelFormDefaults({ category_id: 2, subcategory_id: null }, categories),
    ).toEqual({ category_id: "", subcategory_id: "" });
  });
});
