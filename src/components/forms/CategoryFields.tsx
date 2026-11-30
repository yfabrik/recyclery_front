/** The Catégorie and Sous-catégorie fields: dropdowns, or the picker modal in touch mode. */
import { Category } from "@mui/icons-material";
import { Box, Grid, MenuItem, type FormControlOwnProps } from "@mui/material";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import {
  useController,
  useWatch,
  type Control,
  type ControllerProps,
  type FieldPath,
  type FieldPathValue,
  type FieldValues,
  type UseFormSetValue,
} from "react-hook-form";

import { useTouchLayout } from "../../contexts/TouchLayoutContext";
import type { CategoryModel } from "../../interfaces/Models";
import { SelectedIcon } from "../SelectedIcon";
import {
  CategoryPickerDialog,
  type CategoryPickerStep,
  type CategorySelection,
  type EmptyCategoryOption,
} from "./CategoryPickerDialog";
import { FormSelect, type FormControlProps } from "./FormBase";

const CategoryOptionLabel = ({
  category,
  showIcons = true,
}: {
  category: CategoryModel;
  showIcons?: boolean;
}) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
    {showIcons &&
      (category.icon ? (
        <SelectedIcon iconName={category.icon || "Category"} />
      ) : (
        <Category fontSize="small" />
      ))}
    {category.name}
  </Box>
);

type CategoryFieldProps<
  TFieldValues extends FieldValues = FieldValues,
  TCategoryName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TSubcategoryName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
> = {
  control: Control<TFieldValues, unknown, TTransformedValues>;
  categories: CategoryModel[];
  categoryFieldName?: TCategoryName;
  subcategoryFieldName?: TSubcategoryName;
  categoryLabel?: string;
  subcategoryLabel?: string;
  showIcons?: boolean;
  setValue?: UseFormSetValue<TFieldValues>;
  /**
   * An empty Subcategory is a valid answer (a Category promotion may cover the whole Category):
   * the touch modal then offers it as a card. The dropdown always lists it.
   */
  subcategoryOptional?: boolean;
};

/** Open state of the touch category modal. The step outlives closing, so the fade out keeps it. */
const useCategoryPickerState = () => {
  const { isTouchLayout } = useTouchLayout();
  const [view, setView] = useState<{ open: boolean; step: CategoryPickerStep }>({
    open: false,
    step: "category",
  });

  const openAt = (step: CategoryPickerStep) => setView({ open: true, step });
  const openerRef = useRef<Element | null>(null);

  return {
    ...view,
    isTouchLayout,
    openAt,
    close: () => setView((previous) => ({ ...previous, open: false })),
    /** What tapping a field does in touch mode; undefined keeps the classic dropdown. */
    touchOpen: (step: CategoryPickerStep) =>
      isTouchLayout
        ? () => {
            // The tapped field has taken the focus by now.
            openerRef.current = document.activeElement;
            openAt(step);
          }
        : undefined,
    /** Whether that field is gone, which leaves the closing modal nowhere to send the focus back. */
    hasLostOpener: () => openerRef.current?.isConnected === false,
  };
};

const fieldIn = (cell: HTMLElement | null) =>
  cell?.querySelector<HTMLElement>('[role="combobox"]');

/** The picker of the two fields side by side, with the Grid cells that hold them. */
const useFieldPairPicker = () => {
  const picker = useCategoryPickerState();
  const categoryCellRef = useRef<HTMLDivElement>(null);
  const subcategoryCellRef = useRef<HTMLDivElement>(null);

  return {
    picker,
    categoryCellRef,
    subcategoryCellRef,
    /**
     * Only the Sous-catégorie field can leave under the modal: a new Category redraws it, or hides
     * it for good. The focus then goes to the one on screen, else to the Catégorie field.
     */
    refocusLostOpener: () => {
      if (!picker.hasLostOpener()) return;
      (fieldIn(subcategoryCellRef.current) ?? fieldIn(categoryCellRef.current))?.focus();
    },
  };
};

/**
 * A FormSelect that, given `onTouchOpen`, keeps its look but calls it instead of opening its menu.
 */
const TouchPickerSelect = <
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
  TTransformedValues,
>({
  onTouchOpen,
  ...props
}: Omit<
  ComponentProps<typeof FormSelect<TFieldValues, TName, TTransformedValues>>,
  "extraSelect"
> & { onTouchOpen?: () => void }) => (
  <FormSelect
    // MUI decides on the first render whether `open` is controlled: without a remount, toggling
    // touch mode under a mounted field would leave its menu opening.
    key={onTouchOpen ? "touch" : "classic"}
    {...props}
    extraSelect={
      onTouchOpen && {
        open: false,
        onOpen: onTouchOpen,
        SelectDisplayProps: { "aria-haspopup": "dialog" },
      }
    }
  />
);

type CategoryPickerBindingProps<
  TFieldValues extends FieldValues,
  TCategoryName extends FieldPath<TFieldValues>,
  TTransformedValues,
> = Pick<
  ComponentProps<typeof CategoryPickerDialog>,
  "categories" | "filterCategories" | "emptyCategory" | "subcategoryStep" | "onExited"
> & {
  control: ControllerProps<TFieldValues, TCategoryName, TTransformedValues>["control"];
  categoryFieldName: TCategoryName;
  picker: ReturnType<typeof useCategoryPickerState>;
};

/** The touch category modal, writing the Category field. */
const CategoryPicker = <
  TFieldValues extends FieldValues,
  TCategoryName extends FieldPath<TFieldValues>,
  TTransformedValues,
>({
  control,
  categoryFieldName,
  picker,
  ...dialogProps
}: CategoryPickerBindingProps<TFieldValues, TCategoryName, TTransformedValues>) => {
  const { field } = useController({ control, name: categoryFieldName });

  return (
    <CategoryPickerDialog
      {...dialogProps}
      open={picker.open}
      step={picker.step}
      onStepChange={picker.openAt}
      onClose={picker.close}
      categoryId={field.value}
      onPickCategory={field.onChange}
    />
  );
};

/** What an empty Sous-catégorie reads, in its field and in the touch modal. */
const NO_SUBCATEGORY_LABEL = "Aucune";

/** The modal offers the empty Subcategory only where it is a valid answer. */
const modalEmptyLabel = (subcategoryOptional = false, label = NO_SUBCATEGORY_LABEL) =>
  subcategoryOptional ? label : undefined;

/** The same modal with its Subcategory step, writing both fields. */
const CategorySubcategoryPicker = <
  TFieldValues extends FieldValues,
  TCategoryName extends FieldPath<TFieldValues>,
  TSubcategoryName extends FieldPath<TFieldValues>,
  TTransformedValues,
>({
  subcategoryFieldName,
  emptyLabel,
  ...props
}: Omit<
  CategoryPickerBindingProps<TFieldValues, TCategoryName, TTransformedValues>,
  "subcategoryStep"
> & {
  subcategoryFieldName: TSubcategoryName;
  /** Set only where an empty Subcategory is valid: the modal then offers it. */
  emptyLabel: string | undefined;
}) => {
  const { field } = useController({ control: props.control, name: subcategoryFieldName });

  return (
    <CategoryPicker
      {...props}
      subcategoryStep={{
        selectedId: field.value,
        emptyLabel,
        onPick: field.onChange,
      }}
    />
  );
};

type CategorySelectProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
  TTransformedValues,
> = FormControlProps<TFieldValues, TName, TTransformedValues> & {
  categories: CategoryModel[];
  showIcons?: boolean;
  emptyOption?: EmptyCategoryOption;
  filterCategories?: (cat: CategoryModel) => boolean;
  extra?: FormControlOwnProps;
};

const forTouchModal = (emptyOption: EmptyCategoryOption | undefined) =>
  emptyOption?.showInTouchModal ? emptyOption : undefined;

const CategorySelectField = <
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
  TTransformedValues,
>({
  control,
  name,
  label,
  categories,
  showIcons = true,
  emptyOption,
  filterCategories,
  extra,
  onTouchOpen,
}: CategorySelectProps<TFieldValues, TName, TTransformedValues> & {
  onTouchOpen?: () => void;
}) => {
  const visibleCategories = filterCategories
    ? categories.filter(filterCategories)
    : categories;

  return (
    <TouchPickerSelect
      control={control}
      name={name}
      label={label}
      extra={extra}
      onTouchOpen={onTouchOpen}
    >
      {emptyOption && (
        <MenuItem value={emptyOption.value}>{emptyOption.label}</MenuItem>
      )}
      {visibleCategories.map((category) => (
        <MenuItem key={category.id} value={category.id}>
          <CategoryOptionLabel category={category} showIcons={showIcons} />
        </MenuItem>
      ))}
    </TouchPickerSelect>
  );
};

export const FormCategorySelect = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  name = "category_id" as TName,
  label = "Catégorie",
  ...props
}: CategorySelectProps<TFieldValues, TName, TTransformedValues>) => {
  const picker = useCategoryPickerState();

  return (
    <>
      <CategorySelectField
        {...props}
        name={name}
        label={label}
        onTouchOpen={picker.touchOpen("category")}
      />
      {picker.isTouchLayout && (
        <CategoryPicker
          control={props.control}
          categoryFieldName={name}
          categories={props.categories}
          filterCategories={props.filterCategories}
          emptyCategory={forTouchModal(props.emptyOption)}
          picker={picker}
        />
      )}
    </>
  );
};

type SubcategorySelectProps<
  TFieldValues extends FieldValues,
  TCategoryName extends FieldPath<TFieldValues>,
  TSubcategoryName extends FieldPath<TFieldValues>,
  TTransformedValues,
> = CategoryFieldProps<TFieldValues, TCategoryName, TSubcategoryName, TTransformedValues> & {
  label?: string;
  hideWhenEmpty?: boolean;
  resetOnCategoryChange?: boolean;
  resetInvalidSelection?: boolean;
  emptyOptionLabel?: string;
};

const isEmptyOrListed = (subcategoryId: CategorySelection, subcategories: CategoryModel[]) =>
  subcategoryId === "" ||
  subcategoryId == null ||
  subcategories.some((cat) => String(cat.id) === String(subcategoryId));

/** Calls `reset` when the Category changes. Without `reset`, does nothing. */
const useResetOnCategoryChange = <TCategoryId,>(
  categoryId: TCategoryId,
  reset: (() => void) | undefined,
) => {
  const prevCategoryRef = useRef<TCategoryId | undefined>(undefined);

  useEffect(() => {
    if (!reset) return;
    if (
      prevCategoryRef.current !== undefined &&
      prevCategoryRef.current !== categoryId
    ) {
      reset();
    }
    prevCategoryRef.current = categoryId;
  }, [categoryId, reset]);
};

/** Calls `reset` when the Subcategory is not one of the Category's. Without `reset`, does nothing. */
const useResetInvalidSelection = (isValid: boolean, reset: (() => void) | undefined) => {
  useEffect(() => {
    if (!isValid) reset?.();
  }, [isValid, reset]);
};

/**
 * The Subcategories of the form's current Category, and whether the Subcategory field holds one of
 * them or nothing. Empties that field as `resets` asks, which takes `setValue`.
 */
const useSubcategoryChoices = <
  TFieldValues extends FieldValues,
  TCategoryName extends FieldPath<TFieldValues>,
  TSubcategoryName extends FieldPath<TFieldValues>,
  TTransformedValues,
>({
  control,
  categories,
  categoryFieldName,
  subcategoryFieldName,
  setValue,
  resets,
}: Pick<
  CategoryFieldProps<TFieldValues, TCategoryName, TSubcategoryName, TTransformedValues>,
  "control" | "categories" | "setValue"
> & {
  categoryFieldName: TCategoryName;
  subcategoryFieldName: TSubcategoryName;
  resets: { onCategoryChange: boolean; onInvalidSelection: boolean };
}) => {
  const categoryId = useWatch({ control, name: categoryFieldName });
  const subcategoryId = useWatch({ control, name: subcategoryFieldName });
  const subcats = useMemo(
    () => categories.find((c) => c.id == categoryId)?.subcategories ?? [],
    [categories, categoryId],
  );
  const hasValidSubcategory = isEmptyOrListed(subcategoryId, subcats);
  const clearSubcategory = useMemo(
    () =>
      setValue &&
      (() =>
        setValue(
          subcategoryFieldName,
          "" as FieldPathValue<TFieldValues, TSubcategoryName>,
        )),
    [setValue, subcategoryFieldName],
  );
  useResetOnCategoryChange(categoryId, resets.onCategoryChange ? clearSubcategory : undefined);
  useResetInvalidSelection(
    hasValidSubcategory,
    resets.onInvalidSelection ? clearSubcategory : undefined,
  );

  return { subcats, hasValidSubcategory };
};

const SubcategorySelectField = <
  TFieldValues extends FieldValues,
  TCategoryName extends FieldPath<TFieldValues>,
  TSubcategoryName extends FieldPath<TFieldValues>,
  TTransformedValues,
>({
  control,
  categories,
  categoryFieldName,
  subcategoryFieldName,
  label = "Sous-catégorie",
  showIcons = true,
  hideWhenEmpty = true,
  resetOnCategoryChange = true,
  resetInvalidSelection = true,
  emptyOptionLabel = NO_SUBCATEGORY_LABEL,
  setValue,
  onTouchOpen,
}: SubcategorySelectProps<
  TFieldValues,
  TCategoryName,
  TSubcategoryName,
  TTransformedValues
> & {
  categoryFieldName: TCategoryName;
  subcategoryFieldName: TSubcategoryName;
  onTouchOpen?: () => void;
}) => {
  const { subcats, hasValidSubcategory } = useSubcategoryChoices({
    control,
    categories,
    categoryFieldName,
    subcategoryFieldName,
    setValue,
    resets: {
      onCategoryChange: resetOnCategoryChange,
      onInvalidSelection: resetInvalidSelection,
    },
  });

  if (hideWhenEmpty && (subcats.length === 0 || !hasValidSubcategory)) {
    return null;
  }

  return (
    <TouchPickerSelect
      control={control}
      name={subcategoryFieldName}
      label={label}
      extra={{ disabled: subcats.length < 1 }}
      onTouchOpen={onTouchOpen}
    >
      <MenuItem value="">{emptyOptionLabel}</MenuItem>
      {subcats.map((cat) => (
        <MenuItem key={cat.id} value={cat.id}>
          <CategoryOptionLabel category={cat} showIcons={showIcons} />
        </MenuItem>
      ))}
    </TouchPickerSelect>
  );
};

export const FormSubcategorySelect = <
  TFieldValues extends FieldValues = FieldValues,
  TCategoryName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TSubcategoryName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  categoryFieldName = "category_id" as TCategoryName,
  subcategoryFieldName = "subcategory_id" as TSubcategoryName,
  ...props
}: SubcategorySelectProps<
  TFieldValues,
  TCategoryName,
  TSubcategoryName,
  TTransformedValues
>) => {
  const picker = useCategoryPickerState();

  return (
    <>
      <SubcategorySelectField
        {...props}
        categoryFieldName={categoryFieldName}
        subcategoryFieldName={subcategoryFieldName}
        onTouchOpen={picker.touchOpen("subcategory")}
      />
      {picker.isTouchLayout && (
        <CategorySubcategoryPicker
          control={props.control}
          categories={props.categories}
          categoryFieldName={categoryFieldName}
          subcategoryFieldName={subcategoryFieldName}
          emptyLabel={modalEmptyLabel(props.subcategoryOptional, props.emptyOptionLabel)}
          picker={picker}
        />
      )}
    </>
  );
};

export const FormCategorySubcategoryFields = <
  TFieldValues extends FieldValues = FieldValues,
  TCategoryName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TSubcategoryName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  control,
  categories,
  setValue,
  gridSize = { xs: 12, md: 6 },
  categoryFieldName = "category_id" as TCategoryName,
  subcategoryFieldName = "subcategory_id" as TSubcategoryName,
  categoryLabel = "Catégorie",
  subcategoryLabel = "Sous-catégorie",
  showIcons = true,
  hideWhenEmpty = true,
  resetOnCategoryChange = true,
  resetInvalidSelection = true,
  emptyOptionLabel = NO_SUBCATEGORY_LABEL,
  categoryEmptyOption,
  filterCategories,
  categoryExtra,
  subcategoryOptional,
}: CategoryFieldProps<
  TFieldValues,
  TCategoryName,
  TSubcategoryName,
  TTransformedValues
> & {
  gridSize?: { xs?: number; sm?: number; md?: number; lg?: number };
  hideWhenEmpty?: boolean;
  resetOnCategoryChange?: boolean;
  resetInvalidSelection?: boolean;
  emptyOptionLabel?: string;
  categoryEmptyOption?: EmptyCategoryOption;
  filterCategories?: (cat: CategoryModel) => boolean;
  categoryExtra?: FormControlOwnProps;
}) => {
  const { picker, categoryCellRef, subcategoryCellRef, refocusLostOpener } = useFieldPairPicker();

  return (
    <>
      <Grid size={gridSize} ref={categoryCellRef}>
        <CategorySelectField
          onTouchOpen={picker.touchOpen("category")}
          control={control}
          name={categoryFieldName}
          label={categoryLabel}
          categories={categories}
          showIcons={showIcons}
          emptyOption={categoryEmptyOption}
          filterCategories={filterCategories}
          extra={categoryExtra}
        />
      </Grid>
      <Grid size={gridSize} ref={subcategoryCellRef}>
        <SubcategorySelectField
          control={control}
          categories={categories}
          setValue={setValue}
          categoryFieldName={categoryFieldName}
          subcategoryFieldName={subcategoryFieldName}
          label={subcategoryLabel}
          showIcons={showIcons}
          hideWhenEmpty={hideWhenEmpty}
          resetOnCategoryChange={resetOnCategoryChange}
          resetInvalidSelection={resetInvalidSelection}
          emptyOptionLabel={emptyOptionLabel}
          onTouchOpen={picker.touchOpen("subcategory")}
        />
      </Grid>
      {picker.isTouchLayout && (
        <CategorySubcategoryPicker
          control={control}
          categories={categories}
          filterCategories={filterCategories}
          emptyCategory={forTouchModal(categoryEmptyOption)}
          categoryFieldName={categoryFieldName}
          subcategoryFieldName={subcategoryFieldName}
          emptyLabel={modalEmptyLabel(subcategoryOptional, emptyOptionLabel)}
          picker={picker}
          onExited={refocusLostOpener}
        />
      )}
    </>
  );
};
