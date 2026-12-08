import { describe, expect, it } from "vitest";
import { isApiConflict } from "./apiErrorStatus";

describe("isApiConflict", () => {
  it("is true for an HTTP 409 response", () => {
    expect(isApiConflict({ response: { status: 409 } })).toBe(true);
  });

  it("is false for another status, no response, or not an error object", () => {
    expect(isApiConflict({ response: { status: 400 } })).toBe(false);
    expect(isApiConflict({ response: { status: 500 } })).toBe(false);
    expect(isApiConflict({ message: "Network Error" })).toBe(false);
    expect(isApiConflict(undefined)).toBe(false);
    expect(isApiConflict(null)).toBe(false);
    expect(isApiConflict("409")).toBe(false);
  });
});
