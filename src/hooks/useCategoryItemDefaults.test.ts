import { describe, expect, it } from "vitest";
import type { CategoryModel } from "../interfaces/Models";
import { categoryItemDefaults } from "./useCategoryItemDefaults";

const categories = [
  {
    id: 1,
    name: "Meubles",
    defaultPrice: 20,
    defaultWeight: 8,
    subcategories: [{ id: 11, name: "Chaises", defaultPrice: 5, defaultWeight: 3 }],
  },
] as CategoryModel[];

const base = {
  categories,
  categoryId: 1,
  subcategoryId: "",
  priceDirty: false,
  weightDirty: false,
} satisfies Parameters<typeof categoryItemDefaults>[0];

describe("categoryItemDefaults", () => {
  it("gives the Category's price and weight (Labels page)", () => {
    expect(categoryItemDefaults(base)).toMatchObject({ price: 20, weight: 8 });
  });

  it("prefers the Subcategory's defaults", () => {
    expect(
      categoryItemDefaults({ ...base, subcategoryId: 11 }),
    ).toMatchObject({ price: 5, weight: 3 });
  });

  it("leaves a field the user changed alone", () => {
    expect(
      categoryItemDefaults({ ...base, priceDirty: true, weightDirty: true }),
    ).toMatchObject({ price: undefined, weight: undefined });
  });

  it("never gives a weight when applyWeight is false (labelling an Arrival)", () => {
    expect(
      categoryItemDefaults({ ...base, subcategoryId: 11, applyWeight: false }),
    ).toMatchObject({ price: 5, weight: undefined });
  });

  it("is null without a Category", () => {
    expect(categoryItemDefaults({ ...base, categoryId: "" })).toBeNull();
  });
});
