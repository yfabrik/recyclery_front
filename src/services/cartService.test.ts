import { describe, expect, it } from "vitest";
import { formatBytes } from "./cartService";

// Intl puts a no-break space (U+00A0 or U+202F) between the number and the unit.
const plain = (text: string) => text.replace(/[\u202f\u00a0]/g, " ");

const KiB = 1024;
const MiB = 1024 * KiB;
const GiB = 1024 * MiB;

describe("formatBytes", () => {
  it("keeps bytes under 1 024 as bytes", () => {
    expect(plain(formatBytes(900))).toBe("900 o");
  });

  it("writes kilobytes in lowercase, French style", () => {
    expect(plain(formatBytes(524544))).toBe("512,3 ko");
  });

  it("writes megabytes with one decimal", () => {
    expect(plain(formatBytes(Math.round(18.1 * MiB)))).toBe("18,1 Mo");
  });

  it("writes gigabytes, rounded to one decimal", () => {
    expect(plain(formatBytes(1.25 * GiB))).toBe("1,3 Go");
  });

  it("writes zero as bytes", () => {
    expect(plain(formatBytes(0))).toBe("0 o");
  });

  it("switches unit at exactly 1 024", () => {
    expect(plain(formatBytes(KiB))).toBe("1 ko");
    expect(plain(formatBytes(MiB))).toBe("1 Mo");
  });

  it("stays in gigabytes past 1 024 of them", () => {
    expect(plain(formatBytes(2048 * GiB))).toBe("2 048 Go");
  });
});
