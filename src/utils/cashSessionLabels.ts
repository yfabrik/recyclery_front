import type { CashSession } from "../interfaces/Models";

type SessionDates = Pick<CashSession, "createdAt" | "closed_at">;

const formatSessionDate = (iso: string) => new Date(iso).toLocaleString("fr-FR");

/** When a cash session opened and closed, as the session history shows it: "Pas fermée" while it's open. */
const cashSessionPeriod = (session: SessionDates) => ({
  opened: session.createdAt ? formatSessionDate(session.createdAt) : "—",
  closed: session.closed_at ? formatSessionDate(session.closed_at) : "Pas fermée",
});

type SessionLabelFields = SessionDates & Pick<CashSession, "id">;

/** `Session #<id> - <opened> -> <closed>`: a row of the session history. */
export const sessionHistoryLabel = (session: SessionLabelFields) => {
  const { opened, closed } = cashSessionPeriod(session);
  return `Session #${session.id} - ${opened} -> ${closed}`;
};

/** `Session #<id> · <register> · <opened> → <closed>`: the title of a session's transactions. */
export const sessionTransactionsTitle = (
  session: SessionLabelFields,
  registerName: string,
) => {
  const { opened, closed } = cashSessionPeriod(session);
  return `Session #${session.id} · ${registerName} · ${opened} → ${closed}`;
};
