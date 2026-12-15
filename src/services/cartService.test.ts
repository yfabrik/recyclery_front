import { describe, expect, it } from "vitest";
import { GiB, KiB, MiB } from "../stories/fixtures/bytes";
import { normalizeMoneyText } from "../stories/matchCurrency";
import { formatBytes, formatWeight } from "./cartService";

// Intl puts a no-break space (U+00A0 or U+202F) between the number and the unit;
// `normalizeMoneyText` turns it into a plain space.
describe("formatBytes", () => {
  it("keeps bytes under 1 024 as bytes", () => {
    expect(normalizeMoneyText(formatBytes(900))).toBe("900 o");
  });

  it("writes kilobytes in lowercase, French style", () => {
    expect(normalizeMoneyText(formatBytes(524544))).toBe("512,3 ko");
  });

  it("writes megabytes with one decimal", () => {
    expect(normalizeMoneyText(formatBytes(Math.round(18.1 * MiB)))).toBe(
      "18,1 Mo",
    );
  });

  it("writes gigabytes, rounded to one decimal", () => {
    expect(normalizeMoneyText(formatBytes(1.25 * GiB))).toBe("1,3 Go");
  });

  it("writes zero as bytes", () => {
    expect(normalizeMoneyText(formatBytes(0))).toBe("0 o");
  });

  it("switches unit at exactly 1 024", () => {
    expect(normalizeMoneyText(formatBytes(KiB))).toBe("1 ko");
    expect(normalizeMoneyText(formatBytes(MiB))).toBe("1 Mo");
  });

  it("switches unit when the value rounds up to 1 024", () => {
    expect(normalizeMoneyText(formatBytes(MiB - 1))).toBe("1 Mo");
  });

  it("stays in gigabytes past 1 024 of them", () => {
    expect(normalizeMoneyText(formatBytes(2048 * GiB))).toBe("2 048 Go");
  });
});

describe("formatWeight", () => {
  // Intl puts a no-break space before the unit; compare on plain spaces.
  const plain = (text: string) => text.replace(/\s/g, " ");

  it("keeps the decimals it needs by default", () => {
    expect(plain(formatWeight(12.5))).toBe("12,5 kg");
  });

  it("fixes the decimals when asked", () => {
    expect(plain(formatWeight(12.5, 2))).toBe("12,50 kg");
    expect(plain(formatWeight(4.166, 2))).toBe("4,17 kg");
  });
});
