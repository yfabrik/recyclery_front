import { ArrowBack, CheckCircle, ChevronRight, Close } from "@mui/icons-material";
import {
  Box,
  ButtonBase,
  Dialog,
  DialogContent,
  IconButton,
  Typography,
} from "@mui/material";
import { alpha, type Theme } from "@mui/material/styles";
import { useEffect, useId, useRef, type ComponentType, type ReactNode, type RefObject } from "react";

import type { OptionLook } from "../../constants/optionLooks";
import { useTouchLayout } from "../../contexts/TouchLayoutContext";
import type { CategoryModel } from "../../interfaces/Models";
import { SelectedIcon } from "../SelectedIcon";

export type CategoryPickerStep = "category" | "subcategory";

/** What a Catégorie or Sous-catégorie field holds: the id of an option, or "" for the empty value. */
export type CategoryValue = CategoryModel["id"] | "";

/** The current value of such a field. One that was never filled may hold nothing at all. */
export type CategorySelection = CategoryValue | null | undefined;

/** The entry for the empty Category, listed ahead of the Categories. */
export interface EmptyCategoryOption {
  value: CategoryValue;
  label: string;
  /**
   * Choosing nothing is a real choice here (« Toutes » in a filter bar), not a placeholder: the
   * touch modal then offers it too. The dropdown always lists it.
   */
  showInTouchModal?: boolean;
}

interface PickerOption {
  key: string | number;
  label: string;
  icon?: ReactNode;
  subcategoryCount?: number;
  /** A dashed outline stands for the empty value, where choosing nothing is a real choice. */
  dashed?: boolean;
  selected: boolean;
  onSelect: () => void;
}

const selectedBackground = (theme: Theme) => alpha(theme.palette.primary.main, 0.1);

/** The current value is marked; a dashed outline stands for the empty value. */
const optionOutline = ({ selected, dashed = false }: PickerOption) => ({
  // A multiple of the theme's radius, 12px in touch mode: rounder corners would run into the
  // check and into the Subcategory count.
  borderRadius: 2,
  border: 2,
  borderStyle: dashed ? "dashed" : "solid",
  borderColor: selected ? "primary.main" : "divider",
  bgcolor: selected ? selectedBackground : "background.paper",
  "&.Mui-focusVisible": { outline: 3, outlineStyle: "solid", outlineColor: "primary.light" },
});

const SubcategoryCount = ({ count }: { count: number }) => (
  <Typography variant="body2" color="text.secondary">
    {count === 1 ? "1 sous-catégorie" : `${count} sous-catégories`}
  </Typography>
);

const OptionIcon = ({ icon, size }: { icon: ReactNode; size: number }) => (
  <Box sx={{ display: "flex", color: "primary.main", "& svg": { fontSize: size } }}>{icon}</Box>
);

/** « Cartes »: a vertical card, with the number of Subcategories as a hint. */
const OptionCard = ({ option }: { option: PickerOption }) => (
  <ButtonBase
    onClick={option.onSelect}
    aria-pressed={option.selected}
    sx={{
      ...optionOutline(option),
      position: "relative",
      minHeight: 108,
      flexDirection: "column",
      gap: 0.75,
      p: 1,
      textAlign: "center",
    }}
  >
    {option.icon && <OptionIcon icon={option.icon} size={38} />}
    <Typography fontWeight={600} fontSize="1.1rem" lineHeight={1.2}>
      {option.label}
    </Typography>
    {!!option.subcategoryCount && <SubcategoryCount count={option.subcategoryCount} />}
    {option.selected && (
      <CheckCircle color="primary" sx={{ position: "absolute", top: 10, right: 10 }} />
    )}
  </ButtonBase>
);

/** Stacked, so a selected tile with Subcategories leaves its name as much room as the others. */
const TileMarks = ({ option: { selected, subcategoryCount } }: { option: PickerOption }) => (
  // Without a mark the column leaves the flow, so it takes no gap from the name.
  <Box
    sx={{ display: "flex", flexDirection: "column", alignItems: "center", "&:empty": { display: "none" } }}
  >
    {selected && <CheckCircle color="primary" sx={{ fontSize: 20 }} />}
    {!!subcategoryCount && <ChevronRight color="action" sx={{ fontSize: 20 }} />}
  </Box>
);

/** « Tuiles »: a horizontal tile, where a chevron stands for the Subcategories. */
const OptionTile = ({ option }: { option: PickerOption }) => (
  <ButtonBase
    onClick={option.onSelect}
    aria-pressed={option.selected}
    sx={{
      ...optionOutline(option),
      minHeight: 72,
      justifyContent: "flex-start",
      // Tight on the sides, so that the longest word of a name fits on one line.
      gap: 0.75,
      pl: 1.25,
      pr: 0.5,
      py: 0.5,
      textAlign: "left",
    }}
  >
    {option.icon && <OptionIcon icon={option.icon} size={28} />}
    {/* A name wraps between words: only a word wider than the tile is cut. */}
    <Typography
      fontWeight={600}
      lineHeight={1.2}
      sx={{ flex: 1, minWidth: 0, overflowWrap: "break-word" }}
    >
      {option.label}
    </Typography>
    <TileMarks option={option} />
  </ButtonBase>
);

/** How each look draws one option, and spaces the options out. */
const LOOK_LAYOUTS = {
  cards: { Option: OptionCard, minColumnWidth: 150, gap: 2 },
  // At least 180px; 200 keeps words such as « Matériauthèque » whole at the kiosk width.
  tiles: { Option: OptionTile, minColumnWidth: 200, gap: 1.5 },
} as const satisfies Record<
  OptionLook,
  { Option: ComponentType<{ option: PickerOption }>; minColumnWidth: number; gap: number }
>;

/** Whether the latest input was a key press, rather than a tap or a click. */
const useLastInputWasKey = () => {
  const lastInputWasKey = useRef(false);

  useEffect(() => {
    const onKey = () => (lastInputWasKey.current = true);
    const onPointer = () => (lastInputWasKey.current = false);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointer, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);

  return lastInputWasKey;
};

const OptionGrid = ({
  options,
  lastInputWasKey,
}: {
  options: PickerOption[];
  lastInputWasKey: RefObject<boolean>;
}) => {
  const { optionLook } = useTouchLayout();
  const { Option, minColumnWidth, gap } = LOOK_LAYOUTS[optionLook];
  const gridRef = useRef<HTMLDivElement>(null);

  // The grid is redrawn at each step, which takes the focused button away. From the keyboard, the
  // current option takes over (else the first one), so that Tab carries on from there. Not after a
  // tap: the browser may still draw a focus ring around a button focused by code.
  useEffect(() => {
    if (!lastInputWasKey.current) return;
    const grid = gridRef.current;
    const option =
      grid?.querySelector<HTMLElement>('[aria-pressed="true"]') ??
      grid?.querySelector<HTMLElement>("[aria-pressed]");
    option?.focus();
  }, [lastInputWasKey]);

  return (
    <Box
      ref={gridRef}
      sx={{
        display: "grid",
        gap,
        gridTemplateColumns: `repeat(auto-fill, minmax(${minColumnWidth}px, 1fr))`,
      }}
    >
      {options.map((option) => (
        <Option key={option.key} option={option} />
      ))}
    </Box>
  );
};

/** The same icon as in the dropdown entries, with the same fallback. */
const categoryIcon = ({ icon }: CategoryModel) => <SelectedIcon iconName={icon || "Category"} />;

/** What picking an option tells: whether it already was the current value. */
interface Picked {
  selected: boolean;
}

/** The option of a Category or of a Subcategory. */
const toOption = (
  category: CategoryModel,
  selectedId: CategorySelection,
  onPick: (id: number, picked: Picked) => void,
): PickerOption => {
  const selected = category.id == selectedId;
  return {
    key: category.id,
    label: category.name,
    icon: categoryIcon(category),
    selected,
    onSelect: () => onPick(category.id, { selected }),
  };
};

/** Puts the dashed option, the one for the empty value, ahead of the others. */
const withEmptyOption = (
  options: PickerOption[],
  empty: Pick<PickerOption, "label" | "selected" | "onSelect"> | undefined,
): PickerOption[] => (empty ? [{ ...empty, key: "empty", dashed: true }, ...options] : options);

/** The Subcategory step of the modal: where the current Category's Subcategories are picked. */
interface SubcategoryStep {
  selectedId: CategorySelection;
  /** Set only where an empty Subcategory is valid: adds the dashed option that picks it. */
  emptyLabel?: string;
  onPick: (id: CategoryValue) => void;
}

interface CategoryOptionsArgs {
  categories: CategoryModel[];
  selectedId: CategorySelection;
  /** The empty Category, only where it is a real choice. */
  emptyCategory?: EmptyCategoryOption;
  onPick: (id: CategoryValue, picked: Picked & { hasSubcategories: boolean }) => void;
}

const toCategoryOptions = ({
  categories,
  selectedId,
  emptyCategory,
  onPick,
}: CategoryOptionsArgs) => {
  const options = categories.map((category) => {
    const subcategoryCount = category.subcategories?.length;
    return {
      ...toOption(category, selectedId, (id, picked) =>
        onPick(id, { ...picked, hasSubcategories: !!subcategoryCount }),
      ),
      subcategoryCount,
    };
  });
  const emptySelected = (selectedId ?? "") === emptyCategory?.value;

  return withEmptyOption(
    options,
    emptyCategory && {
      label: emptyCategory.label,
      selected: emptySelected,
      onSelect: () =>
        onPick(emptyCategory.value, { selected: emptySelected, hasSubcategories: false }),
    },
  );
};

const toSubcategoryOptions = (
  subcategories: CategoryModel[],
  {
    selectedId,
    emptyLabel,
    onPick,
  }: Pick<SubcategoryStep, "selectedId" | "emptyLabel"> & {
    onPick: (id: CategoryValue, picked: Picked) => void;
  },
) => {
  const emptySelected = !selectedId;

  return withEmptyOption(
    subcategories.map((subcategory) => toOption(subcategory, selectedId, onPick)),
    emptyLabel === undefined
      ? undefined
      : {
          label: emptyLabel,
          selected: emptySelected,
          onSelect: () => onPick("", { selected: emptySelected }),
        },
  );
};

const PickerHeader = ({
  titleId,
  title,
  onBack,
  onClose,
}: {
  titleId: string;
  title: string;
  onBack?: () => void;
  onClose: () => void;
}) => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      gap: 1,
      px: 2,
      py: 1.5,
      borderBottom: 1,
      borderColor: "divider",
    }}
  >
    {onBack && (
      <IconButton aria-label="Retour aux catégories" onClick={onBack}>
        <ArrowBack />
      </IconButton>
    )}
    <Typography id={titleId} variant="h5" component="h2" sx={{ flex: 1, px: 1 }}>
      {title}
    </Typography>
    <IconButton aria-label="Fermer" onClick={onClose}>
      <Close />
    </IconButton>
  </Box>
);

interface CategoryPickerDialogProps {
  open: boolean;
  step: CategoryPickerStep;
  onStepChange: (step: CategoryPickerStep) => void;
  onClose: () => void;
  categories: CategoryModel[];
  /** Narrows the Category options, like the entries of the dropdown. */
  filterCategories?: (category: CategoryModel) => boolean;
  categoryId: CategorySelection;
  onPickCategory: (id: CategoryValue) => void;
  emptyCategory?: EmptyCategoryOption;
  /** Absent where there is no Subcategory to pick: picking a Category then closes the modal. */
  subcategoryStep?: SubcategoryStep;
  /** Once the modal has faded out, and the focus has been sent back to where it was. */
  onExited?: () => void;
}

/** What one step of the modal shows: its header, and its options. */
interface StepView {
  title: string;
  onBack?: () => void;
  options: PickerOption[];
}

type StepViewProps = Omit<
  CategoryPickerDialogProps,
  "open" | "step" | "subcategoryStep" | "onExited"
>;

const categoryStepView = (
  {
    categories,
    filterCategories = () => true,
    categoryId,
    emptyCategory,
    onPickCategory,
    onStepChange,
    onClose,
  }: StepViewProps,
  subcategoryStep: SubcategoryStep | undefined,
): StepView => ({
  title: "Catégorie",
  options: toCategoryOptions({
    categories: categories.filter(filterCategories),
    selectedId: categoryId,
    emptyCategory,
    onPick: (id, { selected, hasSubcategories }) => {
      // Like the dropdown: only a new value is written, so the form does not see a change.
      if (!selected) onPickCategory(id);
      if (subcategoryStep && hasSubcategories) onStepChange("subcategory");
      else onClose();
    },
  }),
});

const subcategoryStepView = (
  { categories, categoryId, onStepChange, onClose }: StepViewProps,
  subcategoryStep: SubcategoryStep,
): StepView => {
  const category = categories.find((c) => c.id == categoryId);
  return {
    title: `Catégorie › ${category?.name}`,
    onBack: () => onStepChange("category"),
    options: toSubcategoryOptions(category?.subcategories ?? [], {
      ...subcategoryStep,
      onPick: (id, { selected }) => {
        if (!selected) subcategoryStep.onPick(id);
        onClose();
      },
    }),
  };
};

const STEP_VIEWS = {
  category: categoryStepView,
  // Where there is no Subcategory to pick, the modal has its Category step only.
  subcategory: (props: StepViewProps, subcategoryStep: SubcategoryStep | undefined) =>
    subcategoryStep
      ? subcategoryStepView(props, subcategoryStep)
      : categoryStepView(props, subcategoryStep),
} as const satisfies Record<
  CategoryPickerStep,
  (props: StepViewProps, subcategoryStep: SubcategoryStep | undefined) => StepView
>;

/** The touch mode replacement of the Catégorie and Sous-catégorie menus: a grid of big buttons. */
export const CategoryPickerDialog = ({
  open,
  step,
  subcategoryStep,
  onExited,
  ...props
}: CategoryPickerDialogProps) => {
  const titleId = useId();
  const lastInputWasKey = useLastInputWasKey();
  const { title, onBack, options } = STEP_VIEWS[step](props, subcategoryStep);

  return (
    <Dialog
      open={open}
      onClose={props.onClose}
      fullWidth
      maxWidth="xl"
      aria-labelledby={titleId}
      slotProps={{
        // MUI focuses the modal itself on opening, and the browser may ring it, even after a tap.
        paper: { sx: { borderRadius: 4, outline: 0 } },
        transition: { onExited },
      }}
    >
      <PickerHeader titleId={titleId} title={title} onBack={onBack} onClose={props.onClose} />
      <DialogContent sx={{ p: 3 }}>
        <OptionGrid key={step} options={options} lastInputWasKey={lastInputWasKey} />
      </DialogContent>
    </Dialog>
  );
};
