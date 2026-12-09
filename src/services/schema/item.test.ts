import { describe, expect, it } from "vitest";
import type { CategoryModel } from "../../interfaces/Models";
import { labeledItemSchema } from "./item";

const categories = [{ id: 1, name: "Meubles", subcategories: [] }] as unknown as CategoryModel[];

const item = {
  category_id: 1,
  subcategory_id: "",
  weight: 2,
  price: 4,
  description: "",
  condition_state: "good",
};

describe("labeledItemSchema", () => {
  it("allows 100 items on the Labels page", () => {
    expect(labeledItemSchema(categories).safeParse({ ...item, quantity: 100 }).success).toBe(true);
    expect(labeledItemSchema(categories).safeParse({ ...item, quantity: 101 }).success).toBe(false);
  });

  it("caps the quantity at the given maximum", () => {
    const schema = labeledItemSchema(categories, 5);
    expect(schema.safeParse({ ...item, quantity: 5 }).success).toBe(true);
    expect(schema.safeParse({ ...item, quantity: 6 }).success).toBe(false);
  });

  it("needs no location", () => {
    expect(labeledItemSchema(categories).safeParse(item).success).toBe(true);
  });
});
