import { Info } from "@mui/icons-material";
import { ListItem, ListItemIcon, ListItemText } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { getSystemDatabase } from "../../services/api/system";
import { databaseLine } from "./databaseLine";

/** "Base de données" line of the Settings page's "Système" card. */
export const DatabaseInfoItem = () => {
  const database = useQuery({
    queryKey: ["system", "database"],
    queryFn: () => getSystemDatabase().then((response) => response.data.data),
  });

  return (
    <ListItem>
      <ListItemIcon>
        <Info />
      </ListItemIcon>
      <ListItemText
        primary="Base de données"
        secondary={databaseLine(database)}
      />
    </ListItem>
  );
};
