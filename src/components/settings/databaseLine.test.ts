import { describe, expect, it } from "vitest";
import { MiB } from "../../stories/fixtures/bytes";
import { normalizeMoneyText } from "../../stories/matchCurrency";
import { databaseLine } from "./databaseLine";

// Intl puts a no-break space (U+00A0 or U+202F) between a size and its unit;
// `normalizeMoneyText` turns it into a plain space.
describe("databaseLine", () => {
  it("names MariaDB, its version and its sizes", () => {
    expect(
      normalizeMoneyText(
        databaseLine({
          status: "success",
          data: {
            dialect: "mariadb",
            version: "11.4.13",
            usedBytes: Math.round(18.1 * MiB),
            diskBytes: Math.round(33.1 * MiB),
          },
        }),
      ),
    ).toBe("MariaDB 11.4.13 – 18,1 Mo utilisés (33,1 Mo sur disque)");
  });

  it("names SQLite, its version and its sizes", () => {
    expect(
      normalizeMoneyText(
        databaseLine({
          status: "success",
          data: {
            dialect: "sqlite",
            version: "3.44.2",
            usedBytes: Math.round(7.4 * MiB),
            diskBytes: Math.round(8.5 * MiB),
          },
        }),
      ),
    ).toBe("SQLite 3.44.2 – 7,4 Mo utilisés (8,5 Mo sur disque)");
  });

  it("still names the database when the server could not read its size", () => {
    expect(
      databaseLine({
        status: "success",
        data: {
          dialect: "mariadb",
          version: "11.4.13",
          usedBytes: null,
          diskBytes: null,
        },
      }),
    ).toBe("MariaDB 11.4.13 – Taille indisponible");
  });

  it("says it is loading while the request runs", () => {
    expect(databaseLine({ status: "pending" })).toBe("Chargement…");
  });

  it("says it is unavailable when the request fails", () => {
    expect(databaseLine({ status: "error" })).toBe("Indisponible");
  });
});
