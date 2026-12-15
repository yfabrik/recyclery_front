import { useMemo } from "react";
import { ArrivalFilterForm } from "./forms/filters/ArrivalFilterForm";
import {
  arrivalFilterFormSchema,
  getArrivalFilterFormDefaults,
} from "../services/schema/arrival";
import { toArrivalQuery } from "../services/mapper/arrival";
import {
  deleteArrival,
  getArrivalCategoryStats,
  getArrivals,
} from "../services/api/arrival";
import {
  Box,
  Chip,
  Grid,
  IconButton,
  Pagination,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import { Business, Delete, Scale } from "@mui/icons-material";
import { StatCard } from "./StatCard";
import { ArrivalHistoryExport } from "./ArrivalHistoryExport";
import type { ArrivalModel, CategoryModel } from "../interfaces/Models";
import type { ArrivalWithLabelStateDto } from "@recyclerie/api/responses/arrivals";
import { arrivalDeleteTooltip } from "../utils/arrivalDeleteTooltip";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { muiPageCount } from "../services/api/pagination";
import { formatWeight } from "../services/cartService";
import { useUrlFilters } from "../hooks/useUrlFilters";
import {
  getArrivalSourceLabel,
  getArrivalSourceType,
} from "../constants/arrivalSourceTypes";
import { formatDate, now } from "../services/dateService";
import { toast } from "react-toastify";
import {
  getApiErrorMessage,
  getApiSuccessMessage,
} from "../utils/apiToastMessage";

interface ArrivalHistoryProps {
  categories: CategoryModel[];
}

export const ArrivalHistory = ({ categories }: ArrivalHistoryProps) => {
  const defaults = useMemo(() => getArrivalFilterFormDefaults(), []);
  const { filters, setFilters, page, setPage } = useUrlFilters({
    schema: arrivalFilterFormSchema,
    defaults,
    withPage: true,
  });
  const query = useMemo(() => toArrivalQuery(filters), [filters]);

  const queryclient = useQueryClient();
  const {
    data: arrivals = {
      arrivals: [],
      pagination: {
        total: 0,
        page: 1,
        perPage: 50,
        totalPages: 1,
        hasNext: false,
        hasPrevious: false,
      },
    },
  } = useQuery({
    queryKey: ["arrivals", query, page],
    queryFn: () =>
      getArrivals({ ...query, page }).then((result) => ({
        arrivals: result.data.data,
        pagination: result.data.pagination,
      })),
  });
  const { data: categoryStats = [] } = useQuery({
    queryKey: ["arrivalCategoryStats", query],
    queryFn: () =>
      getArrivalCategoryStats(query).then((result) => result.data.data),
  });
  const totalWeight = categoryStats.reduce(
    (sum, stat) => sum + (stat.total_weight ?? 0),
    0,
  );
  const totalCount = categoryStats.reduce(
    (sum, stat) => sum + (stat.count ?? 0),
    0,
  );
  const deleteArrivalMutation = useMutation({
    mutationFn: (id: ArrivalModel["id"]) => {
      return deleteArrival(id);
    },
    onSuccess: (response) => {
      toast.success(getApiSuccessMessage(response, "supression success"));
      queryclient.invalidateQueries({ queryKey: ["arrivals", query, page] });
      queryclient.invalidateQueries({ queryKey: ["arrivalCategoryStats"] });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Erreur lors de la suppression"));
      // A refusal (e.g. 409 labelled arrival) means the list is stale.
      queryclient.invalidateQueries({ queryKey: ["arrivals", query, page] });
    },
  });
  const onDelete = (id: number) => {
    if (!window.confirm("supprimer l'arrivage ?")) return;
    deleteArrivalMutation.mutate(id);
  };
  return (
    <>
      <Paper sx={{ p: 2, mb: 3 }}>
        <ArrivalFilterForm
          categories={categories}
          defaultValues={filters}
          onChange={setFilters}
        />
      </Paper>
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Total"
            value={formatWeight(totalWeight)}
            subtitle={`${totalCount} arrivage(s)`}
            icon={<Scale />}
            color="primary"
          />
        </Grid>
        {/* {categoryStats.map((stat) => (
          <Grid
            key={stat.categorie?.id ?? "unknown"}
            size={{ xs: 12, sm: 6, md: 3 }}
          >
            <StatCard
              title={stat.categorie?.name ?? "Sans catégorie"}
              value={`${stat.total_weight ?? 0} kg`}
              subtitle={`${stat.count ?? 0} arrivage(s)`}
              color="secondary"
            />
          </Grid>
        ))} */}
      </Grid>
      <Paper sx={{ p: 3 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 2,
            mb: 2,
          }}
        >
          <Typography variant="h6">
            Arrivages du jour ({formatDate(now().toDate())})
          </Typography>
          <ArrivalHistoryExport filters={query} />
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>N° Arrivage</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Heure</TableCell>
                <TableCell>Catégorie</TableCell>
                <TableCell>Poids</TableCell>
                <TableCell>Provenance</TableCell>
                <TableCell>Saisi par</TableCell>
                <TableCell>actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {arrivals.arrivals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    <Typography color="textSecondary">
                      Aucun arrivage enregistré aujourd'hui
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                arrivals.arrivals.map((arrival: ArrivalWithLabelStateDto) => (
                  <TableRow key={arrival.id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight="bold">
                        {arrival.id}
                      </Typography>
                    </TableCell>
                    <TableCell>{formatDate(arrival.arrival_date)}</TableCell>
                    <TableCell>{arrival.arrival_time}</TableCell>
                    <TableCell>
                      <Box>
                        <Typography variant="body2">
                          {arrival.categorie?.name}
                        </Typography>
                        {arrival.subcategorie && (
                          <Typography variant="caption" color="textSecondary">
                            {arrival.subcategorie.name}
                          </Typography>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={formatWeight(arrival.weight)}
                        size="small"
                        color="secondary"
                      />
                    </TableCell>
                    <TableCell>
                      <Box
                        sx={{ display: "flex", alignItems: "center", gap: 1 }}
                      >
                        {getArrivalSourceType(arrival.source_type)?.icon ?? (
                          <Business />
                        )}
                        <Box>
                          <Typography variant="body2">
                            {getArrivalSourceLabel(arrival.source_type)}
                          </Typography>
                          {arrival.CollectionPoint && (
                            <Typography variant="caption" color="textSecondary">
                              {arrival.CollectionPoint.name}
                            </Typography>
                          )}
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {arrival.User?.username || "Inconnu"}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Tooltip title={arrivalDeleteTooltip(arrival) ?? ""}>
                        <span>
                          <IconButton
                            aria-label="supprimer l'arrivage"
                            onClick={() => onDelete(arrival.id)}
                            color="error"
                            disabled={!arrival.is_deletable}
                          >
                            <Delete />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <Box sx={{ display: "flex", justifyContent: "center", padding: 1 }}>
          <Pagination
            count={muiPageCount(arrivals.pagination)}
            color="primary"
            page={page}
            onChange={(_e, val) => setPage(val)}
          />
        </Box>
      </Paper>
    </>
  );
};
