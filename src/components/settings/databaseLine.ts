import type {
  SystemDatabaseDialect,
  SystemDatabaseDto,
} from "@recyclerie/api/responses/system";
import { formatBytes } from "../../services/cartService";

const DIALECT_LABELS = {
  mariadb: "MariaDB",
  sqlite: "SQLite",
} satisfies Record<SystemDatabaseDialect, string>;

/** The parts of a `useQuery` result the line reads. */
export type DatabaseLineQuery =
  | { status: "pending" }
  | { status: "error" }
  | { status: "success"; data: SystemDatabaseDto };

/** "18,1 Mo utilisés (33,1 Mo sur disque)", or "Taille indisponible" when the server couldn't read it. */
const sizeText = ({ usedBytes, diskBytes }: SystemDatabaseDto): string =>
  usedBytes === null || diskBytes === null
    ? "Taille indisponible"
    : `${formatBytes(usedBytes)} utilisés (${formatBytes(diskBytes)} sur disque)`;

/**
 * The "Base de données" line of the Settings page, e.g.
 * "MariaDB 11.4.13 – 18,1 Mo utilisés (33,1 Mo sur disque)".
 */
export const databaseLine = (query: DatabaseLineQuery): string => {
  switch (query.status) {
    case "pending":
      return "Chargement…";
    case "error":
      return "Indisponible";
    case "success":
      return `${DIALECT_LABELS[query.data.dialect]} ${query.data.version} – ${sizeText(query.data)}`;
  }
};
