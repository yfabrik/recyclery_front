import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import type { ArrivalListItemDto } from "@recyclerie/api/responses/arrivals";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";
import { useInFlightGuard } from "../hooks/useInFlightGuard";
import { labelFormDefaults } from "../services/arrivalLabelling";
import { labelArrival } from "../services/api/arrival";
import { fetchCategories } from "../services/api/categories";
import { labelArrivalPayloadFromForm } from "../services/mapper/label";
import type { LabeledItemFormOutput } from "../services/schema/item";
import { isApiConflict } from "../utils/apiErrorStatus";
import {
  getApiErrorMessage,
  getApiSuccessMessage,
} from "../utils/apiToastMessage";
import { attachPrintCategories } from "../utils/labelPrintItems";
import { AutoPrintToggle } from "./AutoPrintToggle";
import { LabeledItemForm } from "./forms/LabeledItemForm";
import { useLabelPrint } from "./LabelPrint";
import { Loading } from "./Loading";

const FORM_ID = "labelArrivalForm";

interface LabelArrivalDialogProps {
  /** The Arrival to label; `null` keeps the dialog closed. */
  arrival: ArrivalListItemDto | null;
  onClose: () => void;
}

/**
 * Labels one Arrival: creates its Labeled items (the server splits the weight)
 * and prints their Labels like the Labels page does.
 */
export const LabelArrivalDialog = ({
  arrival,
  onClose,
}: LabelArrivalDialogProps) => {
  const queryClient = useQueryClient();
  const { triggerPrintLabel, labelPrintNode } = useLabelPrint();
  const [autoPrint, setAutoPrint] = useState(true);
  const submitGuard = useInFlightGuard();

  // Labeled items use the sales Categories, as on the Labels page.
  const categories = useQuery({
    queryKey: [
      "categories",
      { only_category: true, include: ["category"], sell: true },
    ],
    queryFn: () =>
      fetchCategories({
        only_category: true,
        include: ["category"],
        sell: true,
      }).then((response) => response.data.data),
  });

  const label = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: ArrivalListItemDto["id"];
      data: LabeledItemFormOutput;
    }) => labelArrival(id, labelArrivalPayloadFromForm(data)),
    onSuccess: (response) => {
      const items = response.data.data ?? [];
      if (autoPrint) {
        triggerPrintLabel(attachPrintCategories(items, categories.data));
      }
      toast.success(
        getApiSuccessMessage(response, `${items.length} article(s) étiqueté(s)`),
      );
      onClose();
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(
          error,
          isApiConflict(error)
            ? "Arrivage déjà étiqueté"
            : "Erreur lors de l'étiquetage",
        ),
      );
      // Already labelled (e.g. from another tab): the refreshed row shows it.
      if (isApiConflict(error)) onClose();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["arrivals"] }),
  });

  const handleSubmit = (data: LabeledItemFormOutput) => {
    if (!arrival) return;
    return submitGuard.run(() =>
      label.mutateAsync({ id: arrival.id, data }).catch(() => undefined),
    );
  };

  return (
    <>
      <Dialog open={arrival !== null} onClose={onClose} maxWidth="sm" fullWidth>
        {arrival && (
          <>
            <DialogTitle>Étiqueter l'arrivage #{arrival.id}</DialogTitle>
            <DialogContent>
              <Loading isLoading={!categories.data}>
                {categories.data && (
                  <LabeledItemForm
                    key={arrival.id}
                    formId={FORM_ID}
                    categories={categories.data}
                    showQuantity
                    arrivalWeight={arrival.weight}
                    defaultValues={labelFormDefaults(arrival, categories.data)}
                    onSubmit={handleSubmit}
                  />
                )}
              </Loading>
              <AutoPrintToggle checked={autoPrint} onChange={setAutoPrint} />
            </DialogContent>
            <DialogActions>
              <Button onClick={onClose}>Plus tard</Button>
              <Button
                type="submit"
                form={FORM_ID}
                variant="contained"
                disabled={submitGuard.isRunning || !categories.data}
              >
                Étiqueter et imprimer
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
      {labelPrintNode}
    </>
  );
};
