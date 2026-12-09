import { describe, expect, it } from "vitest";
import type { LabelFilterFormValues } from "../schema/label";
import { labelArrivalPayloadFromForm, toLabeledItemQuery } from "./label";

const base: LabelFilterFormValues = {
  status: "",
  category_id: null,
  search: "",
  date_from: null,
  date_to: null,
};

describe("toLabeledItemQuery", () => {
  it("sends nothing when every filter is blank", () => {
    expect(toLabeledItemQuery(base)).toEqual({});
  });

  it("forwards only the filters that are set", () => {
    expect(
      toLabeledItemQuery({
        ...base,
        status: "sold",
        category_id: 4,
        search: "chaise",
        date_from: "2026-10-01",
      }),
    ).toEqual({
      status: "sold",
      category_id: 4,
      search: "chaise",
      date_from: "2026-10-01",
    });
  });
});

describe("labelArrivalPayloadFromForm", () => {
  it("sends everything but the weight, which the server splits", () => {
    expect(
      labelArrivalPayloadFromForm({
        category_id: 1,
        subcategory_id: "",
        weight: 12.5,
        price: 4,
        description: "",
        condition_state: "good",
        quantity: 3,
      }),
    ).toEqual({
      category_id: 1,
      subcategory_id: null,
      price: 4,
      description: null,
      condition_state: "good",
      quantity: 3,
    });
  });
});
