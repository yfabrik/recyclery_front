import { Label } from "@mui/icons-material";
import {
  Button,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Typography,
} from "@mui/material";
import type { ArrivalWithLabelStateDto } from "@recyclerie/api/responses/arrivals";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getArrivalSourceLabel } from "../constants/arrivalSourceTypes";
import { useQueryErrorToast } from "../hooks/useQueryErrorToast";
import { getArrivals } from "../services/api/arrival";
import {
  arrivalsOfTheDayQuery,
  isLabelledArrival,
} from "../services/arrivalLabelling";
import { formatWeight } from "../services/cartService";
import { dayjs } from "../services/dateService";
import { LabelArrivalDialog } from "./LabelArrivalDialog";

/**
 * "Arrivages du jour": the arrivals the current User recorded today, each with
 * an "Étiqueter" button until it is labelled.
 */
export const ArrivalsOfTheDay = () => {
  const [arrivalToLabel, setArrivalToLabel] = useState<ArrivalWithLabelStateDto | null>(null);

  // Under ["arrivals", "today"], so saving an arrival refreshes it too.
  const arrivals = useQuery({
    queryKey: ["arrivals", "today", "mine"],
    queryFn: () =>
      getArrivals(arrivalsOfTheDayQuery(new Date())).then(
        (response) => response.data.data,
      ),
  });
  useQueryErrorToast(arrivals.error, "Erreur lors du chargement des arrivages du jour");

  const rows = arrivals.data ?? [];

  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Arrivages du jour
      </Typography>
      {rows.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Aucun arrivage enregistré par vous aujourd'hui.
        </Typography>
      ) : (
        <Table size="small">
          <TableBody>
            {rows.map((arrival) => (
              <ArrivalOfTheDayRow
                key={arrival.id}
                arrival={arrival}
                onLabel={setArrivalToLabel}
              />
            ))}
          </TableBody>
        </Table>
      )}
      <LabelArrivalDialog arrival={arrivalToLabel} onClose={() => setArrivalToLabel(null)} />
    </Paper>
  );
};

const ArrivalOfTheDayRow = ({
  arrival,
  onLabel,
}: {
  arrival: ArrivalWithLabelStateDto;
  onLabel: (arrival: ArrivalWithLabelStateDto) => void;
}) => {
  const labelled = isLabelledArrival(arrival);
  const category = [arrival.categorie?.name, arrival.subcategorie?.name]
    .filter(Boolean)
    .join(" · ");
  return (
    <TableRow hover sx={{ opacity: labelled ? 0.55 : 1 }}>
      <TableCell>
        <Typography variant="body2">
          #{arrival.id} {category}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {dayjs(arrival.createdAt).format("HH:mm")} ·{" "}
          {formatWeight(arrival.weight)} ·{" "}
          {getArrivalSourceLabel(arrival.source_type)}
        </Typography>
      </TableCell>
      <TableCell align="right">
        {labelled ? (
          <Chip
            size="small"
            color="success"
            label={`${arrival.labeled_item_count} étiq.`}
          />
        ) : (
          <Button
            size="small"
            startIcon={<Label />}
            onClick={() => onLabel(arrival)}
          >
            Étiqueter
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
};
