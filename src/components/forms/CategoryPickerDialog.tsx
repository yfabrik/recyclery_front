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

import { useTouchLayout, type CardLook } from "../../contexts/TouchLayoutContext";
import type { CategoryModel } from "../../interfaces/Models";
import { SelectedIcon } from "../SelectedIcon";

export type CategoryPickerStep = "category" | "subcategory";

interface PickerCard {
  key: string | number;
  label: string;
  icon?: ReactNode;
  subcategoryCount?: number;
  /** A dashed card stands for the empty value, where choosing nothing is a real choice. */
  dashed?: boolean;
  selected: boolean;
  onSelect: () => void;
}

const selectedBackground = (theme: Theme) => alpha(theme.palette.primary.main, 0.1);

/** The current value is marked; a dashed outline stands for the empty value. */
const cardOutline = ({ selected, dashed = false }: PickerCard) => ({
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

const CardIcon = ({ icon, size }: { icon: ReactNode; size: number }) => (
  <Box sx={{ display: "flex", color: "primary.main", "& svg": { fontSize: size } }}>{icon}</Box>
);

/** « Cartes »: a vertical card, with the number of Subcategories as a hint. */
const OptionCard = ({ card }: { card: PickerCard }) => (
  <ButtonBase
    onClick={card.onSelect}
    aria-pressed={card.selected}
    sx={{
      ...cardOutline(card),
      position: "relative",
      minHeight: 108,
      flexDirection: "column",
      gap: 0.75,
      p: 1,
      textAlign: "center",
    }}
  >
    {card.icon && <CardIcon icon={card.icon} size={38} />}
    <Typography fontWeight={600} fontSize="1.1rem" lineHeight={1.2}>
      {card.label}
    </Typography>
    {!!card.subcategoryCount && <SubcategoryCount count={card.subcategoryCount} />}
    {card.selected && (
      <CheckCircle color="primary" sx={{ position: "absolute", top: 10, right: 10 }} />
    )}
  </ButtonBase>
);

/** Stacked, so a selected tile with Subcategories leaves its name as much room as the others. */
const TileMarks = ({ card: { selected, subcategoryCount } }: { card: PickerCard }) => (
  // Without a mark the column leaves the flow, so it takes no gap from the name.
  <Box
    sx={{ display: "flex", flexDirection: "column", alignItems: "center", "&:empty": { display: "none" } }}
  >
    {selected && <CheckCircle color="primary" sx={{ fontSize: 20 }} />}
    {!!subcategoryCount && <ChevronRight color="action" sx={{ fontSize: 20 }} />}
  </Box>
);

/** « Tuiles »: a horizontal tile, where a chevron stands for the Subcategories. */
const OptionTile = ({ card }: { card: PickerCard }) => (
  <ButtonBase
    onClick={card.onSelect}
    aria-pressed={card.selected}
    sx={{
      ...cardOutline(card),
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
    {card.icon && <CardIcon icon={card.icon} size={28} />}
    {/* A name wraps between words: only a word wider than the tile is cut. */}
    <Typography
      fontWeight={600}
      lineHeight={1.2}
      sx={{ flex: 1, minWidth: 0, overflowWrap: "break-word" }}
    >
      {card.label}
    </Typography>
    <TileMarks card={card} />
  </ButtonBase>
);

/** How each look draws one card, and spaces the cards out. */
const CARD_LOOKS = {
  cards: { Option: OptionCard, minColumnWidth: 150, gap: 2 },
  // At least 180px; 200 keeps words such as « Matériauthèque » whole at the kiosk width.
  tiles: { Option: OptionTile, minColumnWidth: 200, gap: 1.5 },
} as const satisfies Record<
  CardLook,
  { Option: ComponentType<{ card: PickerCard }>; minColumnWidth: number; gap: number }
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
  cards,
  lastInputWasKey,
}: {
  cards: PickerCard[];
  lastInputWasKey: RefObject<boolean>;
}) => {
  const { cardLook } = useTouchLayout();
  const { Option, minColumnWidth, gap } = CARD_LOOKS[cardLook];
  const gridRef = useRef<HTMLDivElement>(null);

  // The grid is redrawn at each step, which takes the focused button away. From the keyboard, the
  // current card takes over (else the first one), so that Tab carries on from there. Not after a
  // tap: the browser may still draw a focus ring around a card focused by code.
  useEffect(() => {
    if (!lastInputWasKey.current) return;
    const grid = gridRef.current;
    const card =
      grid?.querySelector<HTMLElement>('[aria-pressed="true"]') ??
      grid?.querySelector<HTMLElement>("[aria-pressed]");
    card?.focus();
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
      {cards.map((card) => (
        <Option key={card.key} card={card} />
      ))}
    </Box>
  );
};

/** The same icon as in the dropdown entries, with the same fallback. */
const categoryIcon = ({ icon }: CategoryModel) => <SelectedIcon iconName={icon || "Category"} />;

/** The Subcategory step of the modal: where the current Category's Subcategories are picked. */
interface SubcategoryStep {
  selectedId: unknown;
  /** Set only where an empty Subcategory is valid: adds the dashed card that picks it. */
  emptyLabel?: string;
  onPick: (id: number | "") => void;
}

interface CategoryCardsOptions {
  categories: CategoryModel[];
  selectedId: unknown;
  /** The empty Category, only where it is a real choice (« Toutes » in a filter bar). */
  emptyCategory?: { value: number | string; label: string };
  onPick: (id: number | string, picked: { selected: boolean; hasSubcategories: boolean }) => void;
}

const toCategoryCards = ({
  categories,
  selectedId,
  emptyCategory,
  onPick,
}: CategoryCardsOptions) => {
  const cards: PickerCard[] = categories.map((category) => {
    const selected = category.id == selectedId;
    return {
      key: category.id,
      label: category.name,
      icon: categoryIcon(category),
      subcategoryCount: category.subcategories?.length,
      selected,
      onSelect: () =>
        onPick(category.id, { selected, hasSubcategories: !!category.subcategories?.length }),
    };
  });
  if (!emptyCategory) return cards;

  const emptySelected = (selectedId ?? "") === emptyCategory.value;
  const empty: PickerCard = {
    key: "empty",
    label: emptyCategory.label,
    dashed: true,
    selected: emptySelected,
    onSelect: () =>
      onPick(emptyCategory.value, { selected: emptySelected, hasSubcategories: false }),
  };
  return [empty, ...cards];
};

const toSubcategoryCards = (
  subcategories: CategoryModel[],
  {
    selectedId,
    emptyLabel,
    onPick,
  }: Pick<SubcategoryStep, "selectedId" | "emptyLabel"> & {
    onPick: (id: number | "", picked: { selected: boolean }) => void;
  },
) => {
  const cards: PickerCard[] = subcategories.map((subcategory) => {
    const selected = subcategory.id == selectedId;
    return {
      key: subcategory.id,
      label: subcategory.name,
      icon: categoryIcon(subcategory),
      selected,
      onSelect: () => onPick(subcategory.id, { selected }),
    };
  });
  if (emptyLabel === undefined) return cards;

  const emptySelected = !selectedId;
  const empty: PickerCard = {
    key: "empty",
    label: emptyLabel,
    dashed: true,
    selected: emptySelected,
    onSelect: () => onPick("", { selected: emptySelected }),
  };
  return [empty, ...cards];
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
  /** Narrows the Category cards, like the entries of the dropdown. */
  filterCategories?: (category: CategoryModel) => boolean;
  categoryId: unknown;
  onPickCategory: (id: number | string) => void;
  emptyCategory?: CategoryCardsOptions["emptyCategory"];
  /** Absent where there is no Subcategory to pick: picking a Category then closes the modal. */
  subcategoryStep?: SubcategoryStep;
  /** Once the modal has faded out, and the focus has been sent back to where it was. */
  onExited?: () => void;
}

/** What one step of the modal shows: its header, and its cards. */
interface StepView {
  title: string;
  onBack?: () => void;
  cards: PickerCard[];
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
  hasSubcategoryStep: boolean,
): StepView => ({
  title: "Catégorie",
  cards: toCategoryCards({
    categories: categories.filter(filterCategories),
    selectedId: categoryId,
    emptyCategory,
    onPick: (id, { selected, hasSubcategories }) => {
      // Like the dropdown: only a new value is written, so the form does not see a change.
      if (!selected) onPickCategory(id);
      if (hasSubcategoryStep && hasSubcategories) onStepChange("subcategory");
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
    cards: toSubcategoryCards(category?.subcategories ?? [], {
      ...subcategoryStep,
      onPick: (id, { selected }) => {
        if (!selected) subcategoryStep.onPick(id);
        onClose();
      },
    }),
  };
};

/** The touch mode replacement of the Catégorie and Sous-catégorie menus: every option is a card. */
export const CategoryPickerDialog = ({
  open,
  step,
  subcategoryStep,
  onExited,
  ...props
}: CategoryPickerDialogProps) => {
  const titleId = useId();
  const lastInputWasKey = useLastInputWasKey();
  const { title, onBack, cards } =
    step === "subcategory" && subcategoryStep
      ? subcategoryStepView(props, subcategoryStep)
      : categoryStepView(props, !!subcategoryStep);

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
        <OptionGrid key={step} cards={cards} lastInputWasKey={lastInputWasKey} />
      </DialogContent>
    </Dialog>
  );
};
