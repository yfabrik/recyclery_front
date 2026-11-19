import { describe, expect, it } from "vitest";
import { sessionHistoryLabel, sessionTransactionsTitle } from "./cashSessionLabels";

const openedAt = "2026-11-18T08:30:00.000Z";
const closedAt = "2026-11-18T18:05:00.000Z";
/** As the session history shows a date. */
const shown = (iso: string) => new Date(iso).toLocaleString("fr-FR");

describe("sessionHistoryLabel", () => {
  it("names the session and when it opened and closed", () => {
    expect(sessionHistoryLabel({ id: 1101, createdAt: openedAt, closed_at: closedAt })).toBe(
      `Session #1101 - ${shown(openedAt)} -> ${shown(closedAt)}`,
    );
  });

  it("says \"Pas fermée\" while the session is open", () => {
    expect(sessionHistoryLabel({ id: 1101, createdAt: openedAt, closed_at: null })).toBe(
      `Session #1101 - ${shown(openedAt)} -> Pas fermée`,
    );
  });

  it("shows a dash when the opening date is missing", () => {
    expect(sessionHistoryLabel({ id: 1101, createdAt: "", closed_at: null })).toBe(
      "Session #1101 - — -> Pas fermée",
    );
  });
});

describe("sessionTransactionsTitle", () => {
  it("names the session, its register and its period", () => {
    expect(
      sessionTransactionsTitle({ id: 1101, createdAt: openedAt, closed_at: closedAt }, "Caisse A"),
    ).toBe(`Session #1101 · Caisse A · ${shown(openedAt)} → ${shown(closedAt)}`);
  });

  it("ends with \"Pas fermée\" for a session still open", () => {
    expect(
      sessionTransactionsTitle({ id: 1102, createdAt: openedAt, closed_at: null }, "Caisse A"),
    ).toBe(`Session #1102 · Caisse A · ${shown(openedAt)} → Pas fermée`);
  });
});
