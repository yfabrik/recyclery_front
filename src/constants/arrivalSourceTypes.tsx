import { Home, LocalShipping, Storefront, VolunteerActivism } from "@mui/icons-material";
import type { ReactElement } from "react";
import type { ArrivalSourceType as ApiArrivalSourceType } from "@recyclerie/api/enums";

export type ArrivalSourceTypeValue = ApiArrivalSourceType;

export type ArrivalSourceType = {
  [K in ArrivalSourceTypeValue]: {
    value: K;
    label: string;
    icon: ReactElement;
  };
}[ArrivalSourceTypeValue];

function defineArrivalSourceTypes<const T extends readonly ArrivalSourceType[]>(
  sources: T & (ArrivalSourceTypeValue extends T[number]["value"] ? T : never),
): T {
  return sources;
}

export const ARRIVAL_SOURCE_TYPES = defineArrivalSourceTypes([
  {
    value: "point",
    label: "Point de Collecte",
    icon: <LocalShipping />,
  },
  {
    value: "apport",
    label: "Apport Volontaire",
    icon: <VolunteerActivism />,
  },
  {
    value: "house_clearance",
    label: "Vide Maison",
    icon: <Home />,
  },
  {
    value: "distributor_store",
    label: "Magasin Distributeur",
    icon: <Storefront />,
  },
] as const);

export const getArrivalSourceType = (value: string) =>
  ARRIVAL_SOURCE_TYPES.find((source) => source.value === value);

export const getArrivalSourceLabel = (sourceType: ArrivalSourceTypeValue | string) =>
  getArrivalSourceType(sourceType)?.label ?? sourceType;
