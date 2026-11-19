import { Box, Card, CardContent, Skeleton, Typography } from "@mui/material";
import { useId } from "react";
import { countLabel, formatCount } from "../admin/salesAnalytics/format";
import { breakdownTotal, formatSignedCurrency, type BreakdownRow } from "./historyBreakdown";

interface BreakdownCardProps {
  title: string;
  /** In display order. */
  rows: readonly BreakdownRow[];
  /** Skeletons in place of the total and the rows. */
  loading?: boolean;
  /** Shown in place of the rows, e.g. when the query failed. */
  error?: string | undefined;
}

const iconColor = (color: BreakdownRow["color"]) =>
  !color || color === "default" ? "text.secondary" : `${color}.main`;

/**
 * Transactions broken down by one key: the total count and net amount in the
 * header, then `<label> · <count> · <amount>` per row. `StatCard` shows a single number.
 */
export const BreakdownCard = ({
  title,
  rows,
  loading = false,
  error,
}: BreakdownCardProps) => {
  const titleId = useId();
  const total = breakdownTotal(rows);
  const showTotal = !loading && !error && rows.length > 0;

  return (
    <Card component="section" aria-labelledby={titleId} aria-busy={loading} sx={{ height: "100%" }}>
      <CardContent>
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 1,
            mb: 1.5,
          }}
        >
          <Typography id={titleId} variant="subtitle1" fontWeight="bold">
            {title}
          </Typography>
          {loading ? (
            <Skeleton width={140} />
          ) : (
            showTotal && (
              <Typography variant="body2" fontWeight="bold" data-testid="breakdown-total">
                {countLabel(total.count, "transaction")} · {formatSignedCurrency(total.amount)}
              </Typography>
            )
          )}
        </Box>

        {loading ? (
          <>
            <Skeleton />
            <Skeleton />
            <Skeleton width="60%" />
          </>
        ) : error ? (
          <Typography variant="body2" color="error">
            {error}
          </Typography>
        ) : rows.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Aucune transaction
          </Typography>
        ) : (
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {rows.map((row) => (
              <Box
                component="li"
                key={row.key}
                sx={{ display: "flex", alignItems: "center", gap: 1, py: 0.5 }}
              >
                {row.icon && (
                  <Box
                    component="span"
                    aria-hidden
                    sx={{ display: "flex", color: iconColor(row.color), "& svg": { fontSize: 20 } }}
                  >
                    {row.icon}
                  </Box>
                )}
                <Typography variant="body2">
                  {row.label} · {formatCount(row.count)} ·{" "}
                  <Box
                    component="span"
                    sx={{ fontWeight: "bold", color: row.amount < 0 ? "error.main" : undefined }}
                  >
                    {formatSignedCurrency(row.amount)}
                  </Box>
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
};
