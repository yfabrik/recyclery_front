import { describe, expect, it } from "vitest";
import {
  buildSearchParams,
  parseFiltersFromParams,
} from "../../hooks/useUrlFilters";
import {
  getSaleHistoryFilterFormDefaults,
  saleHistoryFilterFormSchema,
} from "./sale";

const defaults = getSaleHistoryFilterFormDefaults();

const fromUrl = (search: string) =>
  parseFiltersFromParams(
    new URLSearchParams(search),
    saleHistoryFilterFormSchema,
    defaults,
  );

describe("saleHistoryFilterFormSchema current_session", () => {
  it("defaults to true", () => {
    expect(defaults.current_session).toBe(true);
    expect(fromUrl("").current_session).toBe(true);
  });

  it('reads the URL string "false" as false', () => {
    expect(fromUrl("current_session=false").current_session).toBe(false);
    expect(
      saleHistoryFilterFormSchema.parse({ ...defaults, current_session: "false" })
        .current_session,
    ).toBe(false);
  });

  it('reads the URL string "true" as true', () => {
    expect(fromUrl("current_session=true").current_session).toBe(true);
  });

  it("keeps the form's boolean as it is", () => {
    expect(
      saleHistoryFilterFormSchema.parse({ ...defaults, current_session: false })
        .current_session,
    ).toBe(false);
  });

  it("is written to the URL only when off, and reads back", () => {
    expect(
      buildSearchParams(defaults, defaults, 1, true).has("current_session"),
    ).toBe(false);

    const params = buildSearchParams(
      { ...defaults, current_session: false },
      defaults,
      1,
      true,
    );
    expect(params.get("current_session")).toBe("false");
    expect(fromUrl(params.toString()).current_session).toBe(false);
  });
});
