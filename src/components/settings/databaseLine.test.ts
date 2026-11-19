import { describe, expect, it } from "vitest";
import { databaseLine } from "./databaseLine";

describe("databaseLine", () => {
  it("names MariaDB and its version", () => {
    expect(
      databaseLine({
        status: "success",
        data: { dialect: "mariadb", version: "11.4.13" },
      }),
    ).toBe("MariaDB 11.4.13");
  });

  it("names SQLite and its version", () => {
    expect(
      databaseLine({
        status: "success",
        data: { dialect: "sqlite", version: "3.44.2" },
      }),
    ).toBe("SQLite 3.44.2");
  });

  it("says it is loading while the request runs", () => {
    expect(databaseLine({ status: "pending" })).toBe("Chargement…");
  });

  it("says it is unavailable when the request fails", () => {
    expect(databaseLine({ status: "error" })).toBe("Indisponible");
  });
});
