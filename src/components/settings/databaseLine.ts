import type {
  SystemDatabaseDialect,
  SystemDatabaseDto,
} from "@recyclerie/api/responses/system";

const DIALECT_LABELS = {
  mariadb: "MariaDB",
  sqlite: "SQLite",
} satisfies Record<SystemDatabaseDialect, string>;

/** The parts of a `useQuery` result the line reads. */
export type DatabaseLineQuery =
  | { status: "pending" }
  | { status: "error" }
  | { status: "success"; data: SystemDatabaseDto };

/** The "Base de données" line of the Settings page, e.g. "MariaDB 11.4.13". */
export const databaseLine = (query: DatabaseLineQuery): string => {
  switch (query.status) {
    case "pending":
      return "Chargement…";
    case "error":
      return "Indisponible";
    case "success":
      return `${DIALECT_LABELS[query.data.dialect]} ${query.data.version}`;
  }
};
