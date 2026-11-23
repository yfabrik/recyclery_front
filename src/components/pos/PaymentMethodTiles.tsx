import { Box, Button, FormHelperText, Typography } from "@mui/material";
import { useId } from "react";
import { useController, useFormContext } from "react-hook-form";
import {
  PAYMENT_METHODS,
  type PaymentMethodValue,
} from "../../constants/paymentMethods";
import type {
  CartFormValues,
  CartFormOutput as CartSchema,
} from "../../services/schema/cart";

/**
 * Which Payment methods get a tile. Store credit (Avoir) does not: it only comes in through the
 * gift-card scan field. Mixte names a Sale paid several ways, never one Payment's mode.
 * Exhaustive, so a new Payment method must be placed here before it can show (or not) as a tile.
 */
const IS_TILE = {
  cash: true,
  card: true,
  check: true,
  giftcard: false,
  mixed: false,
  transfer: true,
} as const satisfies Record<PaymentMethodValue, boolean>;

type TileMethodValue = {
  [K in PaymentMethodValue]: (typeof IS_TILE)[K] extends true ? K : never;
}[PaymentMethodValue];

type TileMethod = Extract<
  (typeof PAYMENT_METHODS)[number],
  { value: TileMethodValue }
>;

const isTileMethod = (
  method: (typeof PAYMENT_METHODS)[number],
): method is TileMethod => IS_TILE[method.value];

/** The tiles, in `PAYMENT_METHODS` order: Espèces, Carte bancaire, Chèque, Virement. */
const TILE_METHODS = PAYMENT_METHODS.filter(isTileMethod);

interface PaymentMethodTilesProps {
  /** Index of the Payment in `payment_splits`. */
  index: number;
}

/**
 * The Payment method of one Payment, picked from four tiles (Espèces, Carte bancaire, Chèque,
 * Virement). Nothing is pre-selected: while no mode is chosen the tiles are dashed; the chosen
 * tile is filled in its mode's colour. Shows the refusal message of a Payment that has an amount
 * but no mode.
 *
 * Reads the form from `FormProvider`.
 */
export const PaymentMethodTiles = ({ index }: PaymentMethodTilesProps) => {
  const { control } = useFormContext<CartFormValues, unknown, CartSchema>();
  const { field, fieldState } = useController({
    control,
    name: `payment_splits.${index}.method`,
  });
  const errorId = useId();

  const hasNoMode = field.value == null;
  const borderStyle = hasNoMode ? "dashed" : "solid";

  return (
    <Box>
      <Box
        role="group"
        aria-label="Mode de paiement"
        aria-describedby={fieldState.error ? errorId : undefined}
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 1,
        }}
      >
        {TILE_METHODS.map((method, tileIndex) => {
          const selected = field.value === method.value;
          return (
            <Button
              key={method.value}
              // Lets react-hook-form focus the row when the Sale is refused.
              ref={tileIndex === 0 ? field.ref : undefined}
              type="button"
              variant={selected ? "contained" : "outlined"}
              color={method.color}
              aria-pressed={selected}
              disableElevation
              onClick={() => field.onChange(method.value)}
              onBlur={field.onBlur}
              sx={{
                flexDirection: "column",
                gap: 0.5,
                minWidth: 0,
                px: 0.5,
                py: 1,
                textTransform: "none",
                borderStyle,
                "&:hover": { borderStyle },
              }}
            >
              {method.icon}
              <Typography
                component="span"
                variant="caption"
                sx={{ fontWeight: 500, lineHeight: 1.2 }}
              >
                {method.label}
              </Typography>
            </Button>
          );
        })}
      </Box>
      {fieldState.error && (
        <FormHelperText id={errorId} error>
          {fieldState.error.message}
        </FormHelperText>
      )}
    </Box>
  );
};
