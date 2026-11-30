import { ArrowBack, CheckCircle, Close } from "@mui/icons-material";
import {
  Box,
  ButtonBase,
  Dialog,
  DialogContent,
  IconButton,
  Typography,
} from "@mui/material";
import { alpha, type Theme } from "@mui/material/styles";
import { useId, type ReactNode } from "react";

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
  borderRadius: 4,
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
    {card.icon && (
      <Box sx={{ display: "flex", color: "primary.main", "& svg": { fontSize: 38 } }}>
        {card.icon}
      </Box>
    )}
    <Typography fontWeight={600} fontSize="1.1rem" lineHeight={1.2}>
      {card.label}
    </Typography>
    {!!card.subcategoryCount && <SubcategoryCount count={card.subcategoryCount} />}
    {card.selected && (
      <CheckCircle color="primary" sx={{ position: "absolute", top: 10, right: 10 }} />
    )}
  </ButtonBase>
);

const OptionGrid = ({ cards }: { cards: PickerCard[] }) => (
  <Box
    sx={{
      display: "grid",
      gap: 2,
      gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
    }}
  >
    {cards.map((card) => (
      <OptionCard key={card.key} card={card} />
    ))}
  </Box>
);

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
  onPick: (id: number | string, hasSubcategories: boolean) => void;
}

const toCategoryCards = ({
  categories,
  selectedId,
  emptyCategory,
  onPick,
}: CategoryCardsOptions) => {
  const cards: PickerCard[] = categories.map((category) => ({
    key: category.id,
    label: category.name,
    icon: categoryIcon(category),
    subcategoryCount: category.subcategories?.length,
    selected: category.id == selectedId,
    onSelect: () => onPick(category.id, !!category.subcategories?.length),
  }));
  if (!emptyCategory) return cards;

  const empty: PickerCard = {
    key: "empty",
    label: emptyCategory.label,
    dashed: true,
    selected: (selectedId ?? "") === emptyCategory.value,
    onSelect: () => onPick(emptyCategory.value, false),
  };
  return [empty, ...cards];
};

const toSubcategoryCards = (
  subcategories: CategoryModel[],
  { selectedId, emptyLabel, onPick }: SubcategoryStep,
) => {
  const cards: PickerCard[] = subcategories.map((subcategory) => ({
    key: subcategory.id,
    label: subcategory.name,
    icon: categoryIcon(subcategory),
    selected: subcategory.id == selectedId,
    onSelect: () => onPick(subcategory.id),
  }));
  if (emptyLabel === undefined) return cards;

  const empty: PickerCard = {
    key: "empty",
    label: emptyLabel,
    dashed: true,
    selected: !selectedId,
    onSelect: () => onPick(""),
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
}

/** What one step of the modal shows: its header, and its cards. */
interface StepView {
  title: string;
  onBack?: () => void;
  cards: PickerCard[];
}

type StepViewProps = Omit<CategoryPickerDialogProps, "open" | "step" | "subcategoryStep">;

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
    onPick: (id, hasSubcategories) => {
      onPickCategory(id);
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
      onPick: (id) => {
        subcategoryStep.onPick(id);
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
  ...props
}: CategoryPickerDialogProps) => {
  const titleId = useId();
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
      slotProps={{ paper: { sx: { borderRadius: 4 } } }}
    >
      <PickerHeader titleId={titleId} title={title} onBack={onBack} onClose={props.onClose} />
      <DialogContent sx={{ p: 3 }}>
        <OptionGrid key={step} cards={cards} />
      </DialogContent>
    </Dialog>
  );
};
