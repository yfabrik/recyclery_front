import { Category, Visibility, VisibilityOff } from "@mui/icons-material";
import {
  Box,
  Card,
  CardContent,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  FormLabel,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Switch,
  TextField,
  Typography,
  useRadioGroup,
  useTheme,
  type FormControlOwnProps,
  type SelectProps,
  type TextFieldProps
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  Controller,
  useController,
  useWatch,
  type Control,
  type ControllerProps,
  type FieldPath,
  type FieldPathValue,
  type FieldValues,
  type SubmitHandler,
  type UseFormSetValue,
} from "react-hook-form";

import { DatePicker, type DatePickerProps } from "@mui/x-date-pickers/DatePicker";
import { TimePicker } from "@mui/x-date-pickers/TimePicker";
import { renderTimeViewClock } from "@mui/x-date-pickers/timeViewRenderers";
import dayjs from "dayjs";
import {
  PAYMENT_METHODS,
} from "../../constants/paymentMethods";
import {
  TRANSACTION_TYPES,
} from "../../constants/transactionTypes";
import { useTouchLayout } from "../../contexts/TouchLayoutContext";
import type { CategoryModel } from "../../interfaces/Models";
import { MuiIconSelect, type MuiIconSelectProps } from "../MuiIconSelect";
import { SelectedIcon } from "../SelectedIcon";
import {
  CategoryPickerDialog,
  type CategoryPickerStep,
  type CategorySelection,
  type EmptyCategoryOption,
} from "./CategoryPickerDialog";
import { parseHtmlNumberInput } from "./parseHtmlNumberInput";
export interface BaseFormProps< TFieldValues extends FieldValues = FieldValues,TTransformedValues = TFieldValues> {
  formId: string;
  defaultValues?: Partial<TFieldValues> | null;
  onSubmit: SubmitHandler<TTransformedValues>;
}

interface FormControlProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
> {
  control: ControllerProps<TFieldValues, TName, TTransformedValues>["control"]; //Control<TFieldValues>
  name: TName;
  label: string;
  children?: ReactNode;
}

const getFieldErrorMessage = (error: unknown): string | undefined => {
  if (!error || typeof error !== "object") return undefined;

  const maybeMessage = (error as { message?: unknown }).message;
  if (typeof maybeMessage === "string" && maybeMessage.length > 0) return maybeMessage;

  if (Array.isArray(error)) {
    for (const item of error) {
      const message = getFieldErrorMessage(item);
      if (message) return message;
    }
    return undefined;
  }

  for (const value of Object.values(error as Record<string, unknown>)) {
    const message = getFieldErrorMessage(value);
    if (message) return message;
  }

  return undefined;
};

export const FormInput = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  name,
  control,
  label,
  extra,
}: FormControlProps<TFieldValues, TName, TTransformedValues> & {
  extra?: TextFieldProps;
}) => {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          fullWidth
          label={label}
          {...field}
          {...extra}
          helperText={fieldState.invalid && fieldState.error?.message}
          error={fieldState.invalid}
          aria-invalid={fieldState.invalid}
        />
      )}
    />
  );
};

const hideNumberSpinnersSx = {
  "& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button": {
    WebkitAppearance: "none",
    margin: 0,
  },
  "& input[type=number]": {
    MozAppearance: "textfield",
  },
} as const;

/** Number field boundary: DOM string → RHF `"" | number` (like FormDate for dates). */
export const FormNumber = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  name,
  control,
  label,
  extra,
  hideSpinners = false
}: FormControlProps<TFieldValues, TName, TTransformedValues> & {
  extra?: Omit<TextFieldProps, "type" | "value" | "onChange">;
  hideSpinners?: boolean;
}) => {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          fullWidth
          label={label}
          type="number"
          {...extra}
          name={field.name}
          onBlur={field.onBlur}
          inputRef={field.ref}
          value={field.value ?? ""}
          onChange={(e) => {
            field.onChange(parseHtmlNumberInput(e.target.value));
          }}
          helperText={fieldState.invalid && fieldState.error?.message}
          error={fieldState.invalid}
          aria-invalid={fieldState.invalid}
          slotProps={{
            ...extra?.slotProps,
            htmlInput: {
              step: "any",
              inputMode: "decimal",
              ...extra?.slotProps?.htmlInput,
            },
          }}
          sx={[
            hideSpinners ? hideNumberSpinnersSx : undefined,
            ...(Array.isArray(extra?.sx) ? extra.sx : [extra?.sx]),
          ]}
        />
      )}
    />
  );
};

export const FormPasswordInput = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  name,
  control,
  label,
  extra,
}: FormControlProps<TFieldValues, TName, TTransformedValues> & {
  extra?: TextFieldProps;
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          fullWidth
          label={label}
          {...field}
          {...extra}
          type={showPassword ? "text" : "password"}
          helperText={fieldState.invalid && fieldState.error?.message}
          error={fieldState.invalid}
          aria-invalid={fieldState.invalid}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                    onClick={() => setShowPassword((show) => !show)}
                    onMouseDown={(e) => e.preventDefault()}
                    edge="end"
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
      )}
    />
  );
};

export const FormSwitch = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  name,
  control,
  label,
}: FormControlProps<TFieldValues, TName, TTransformedValues>) => {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <FormControlLabel
          control={
            <Switch
              {...field}
              checked={field.value}
            // onChange={field.onChange}
            />
          }
          label={label}
        />
      )}
    />
  );
};

export const FormSelect = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  name,
  control,
  label,
  children,
  extra,
  extraSelect,
}: FormControlProps<TFieldValues, TName, TTransformedValues> & {
  extra?: FormControlOwnProps;
  extraSelect?: Omit<SelectProps, "value" | "onChange" | "label" | "labelId">;
}) => {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <FormControl fullWidth {...extra} error={fieldState.invalid}>
          <InputLabel id={`${name}_label`} shrink>
            {label}
          </InputLabel>
          <Select
            labelId={`${name}_label`}
            label={label}
            {...field}
            {...extraSelect}
            displayEmpty
            error={fieldState.invalid}
          >
            {children}
          </Select>
          {fieldState.invalid && (
            <FormHelperText>{fieldState.error?.message}</FormHelperText>
          )}
        </FormControl>
      )}
    />
  );
};

export const FormDate = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  name,
  control,
  label,
  extra
}: FormControlProps<TFieldValues, TName, TTransformedValues> & { extra?: DatePickerProps }) => {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <DatePicker
          label={label}
          slotProps={{
            textField: {
              fullWidth: true,
              error: fieldState.invalid,
              helperText: fieldState.invalid && fieldState.error?.message,
            },
          }}
          {...extra}
          {...field}
          format={extra?.format ?? "DD/MM/YYYY"}
          value={field.value ? dayjs(field.value) : null}
          onChange={(value) => field.onChange(value ? value.toDate() : null)}
        />
      )}
    />
  );
};

export const FormTime = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  name,
  control,
  label,
}: FormControlProps<TFieldValues, TName, TTransformedValues>) => {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TimePicker
          label={label}
          ampm={false}
          viewRenderers={{
            hours: renderTimeViewClock,
            minutes: renderTimeViewClock,
          }}
          slotProps={{
            textField: {
              error: fieldState.invalid,
              helperText: fieldState.invalid && fieldState.error?.message,
              fullWidth: true,
            },
          }}
          {...field}
          value={field.value ? dayjs(field.value) : null}
          onChange={(value) => field.onChange(value ? value.toDate() : null)}
        />
      )}
    />
  );
};

export const FormRadio = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  name,
  control,
  label,
  extra,
  children,
}: FormControlProps<TFieldValues, TName, TTransformedValues> & {
  extra?: FormControlOwnProps;
}) => {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <FormControl error={fieldState.invalid} fullWidth {...extra}>
          <FormLabel id={name}>{label}</FormLabel>
          <RadioGroup aria-labelledby={name} {...field}>
            {children}
          </RadioGroup>
          {fieldState.invalid && (
            <FormHelperText>{fieldState.error?.message}</FormHelperText>
          )}
        </FormControl>
      )}
    />
  );
};

export const FormIconSelect = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  name,
  control,
  label,
  extra,
}: FormControlProps<TFieldValues, TName, TTransformedValues> & {
  extra?: Omit<MuiIconSelectProps, "value" | "onChange">;
}) => {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <MuiIconSelect
          {...extra}
          label={label}
          value={field.value ?? null}
          onChange={field.onChange}
          TextFieldProps={{
            ...extra?.TextFieldProps,
            fullWidth: true,
            error: fieldState.invalid,
            helperText: fieldState.invalid ? fieldState.error?.message : undefined,
          }}
        />
      )}
    />
  );
};

interface FormRadioCardProps {
  value: string;
  label: string;
  icon?: ReactNode;
}
export const FormRadioCard = ({ value, label, icon }: FormRadioCardProps) => {
  const radioGroup = useRadioGroup();
  const theme = useTheme();
  const isSelected = radioGroup?.value === value;

  return (
    <Box
      sx={{
        position: "relative",
        "&:hover": {
          backgroundColor: theme.palette.action.hover,
        },
      }}
    >
      <FormControlLabel
        value={value}
        control={
          <Radio
            sx={{
              position: "absolute",
              opacity: 0,
              width: 0,
              height: 0,
              margin: 0,
              pointerEvents: "none",
            }}
          />
        }
        label=""
        sx={{
          margin: 0,
          position: "absolute",
          width: "100%",
          height: "100%",
          zIndex: 2,
          cursor: "pointer",
          backgroundColor: "transparent",
        }}
      />
      <Card
        sx={{
          cursor: "pointer",
          border: isSelected
            ? `2px solid ${theme.palette.primary.main}`
            : `1px solid ${theme.palette.divider}`,
          backgroundColor: isSelected
            ? alpha(theme.palette.primary.main, 0.1)
            : theme.palette.background.paper,
          minHeight: 100,
          width: "100%",
          position: "relative",
          zIndex: 1,
          pointerEvents: "none",
        }}
      >
        <CardContent sx={{ textAlign: "center" }}>
          {icon && (
            <Box
              sx={{
                color: isSelected
                  ? theme.palette.primary.main
                  : "text.secondary",
                mb: 1,
              }}
            >
              {icon}
            </Box>
          )}
          <Typography
            variant="body1"
            fontWeight={isSelected ? "bold" : "normal"}
          >
            {label}
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};


const withMultiSelectCheckboxes = (
  children: ReactNode,
  selectedValues: unknown[],
): ReactNode =>
  Children.map(children, (child) => {
    if (!isValidElement(child)) return child;

    const menuItem = child as ReactElement<{ value?: unknown; children?: ReactNode }>;
    if (menuItem.props.value === undefined) return child;

    const value = menuItem.props.value;
    const checked =
      Array.isArray(selectedValues) && selectedValues.includes(value);

    return cloneElement(menuItem, {
      children: (
        <>
          <Checkbox checked={checked} />
          {menuItem.props.children}
        </>
      ),
    });
  });

export const FormMultiSelect = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  name,
  control,
  label,
  children,
  extra,
  renderValue,
  showCheckboxes = false,
}: FormControlProps<TFieldValues, TName, TTransformedValues> & {
  extra?: FormControlOwnProps;
  renderValue?: (selected: FieldPathValue<TFieldValues, TName>) => ReactNode;
  /** Prepends a read-only checkbox to each MenuItem (ListSubheader etc. unchanged). */
  showCheckboxes?: boolean;
}) => {
  const labelId = `${name}-label`;

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const errorMessage = getFieldErrorMessage(fieldState.error);
        const selectChildren = showCheckboxes
          ? withMultiSelectCheckboxes(children, field.value ?? [])
          : children;

        return (
          <FormControl fullWidth error={fieldState.invalid} {...extra}>
            <InputLabel id={labelId} shrink>
              {label}
            </InputLabel>
            <Select
              multiple
              labelId={labelId}
              label={label}
              renderValue={renderValue}
              {...field}
              displayEmpty
              error={fieldState.invalid}
            >
              {selectChildren}
            </Select>
            {fieldState.invalid && errorMessage && (
              <FormHelperText>{errorMessage}</FormHelperText>
            )}
          </FormControl>
        );
      }}
    />
  );
};

export interface FormCheckboxGroupOption {
  value: string | number;
  label: string;
}

export const FormCheckboxGroup = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  name,
  control,
  label,
  options,
  extra,
}: FormControlProps<TFieldValues, TName, TTransformedValues> & {
  options: FormCheckboxGroupOption[];
  extra?: FormControlOwnProps;
}) => {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => {
        const value: (number | string)[] = Array.isArray(field.value) ? field.value : [];
        const toggle = (optionValue: number | string) => {
          const next = value.includes(optionValue)
            ? value.filter((v) => v !== optionValue)
            : [...value, optionValue];
          field.onChange(next);
        };
        return (
          <FormControl component="fieldset" variant="standard" fullWidth {...extra}>
            <FormLabel component="legend">{label}</FormLabel>
            <FormGroup>
              {options.map((opt) => (
                <FormControlLabel
                  key={opt.value}
                  control={
                    <Checkbox
                      checked={value.includes(opt.value)}
                      onChange={() => toggle(opt.value)}
                      name={opt.value.toString()}
                    />
                  }
                  label={opt.label}
                />
              ))}
            </FormGroup>
          </FormControl>
        );
      }}
    />
  );
};

export const FormPaymentMethodSelect = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  control,
  name,
  label,
  allLabel = "Tous les types de paiement",
}: FormControlProps<TFieldValues, TName, TTransformedValues> & {
  allLabel?: string;
}) => (
  <FormSelect control={control} name={name} label={label}>
    <MenuItem value="">{allLabel}</MenuItem>
    {PAYMENT_METHODS.map((method) => (
      <MenuItem key={method.value} value={method.value}>
        {method.label}
      </MenuItem>
    ))}
  </FormSelect>
);

export const FormTransactionTypeSelect = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  control,
  name,
  label,
  allLabel = "Tous les types de transactions",
}: FormControlProps<TFieldValues, TName, TTransformedValues> & {
  allLabel?: string;
}) => (
  <FormSelect control={control} name={name} label={label}>
    <MenuItem value="">{allLabel}</MenuItem>
    {TRANSACTION_TYPES.map((type) => (
      <MenuItem key={type.value} value={type.value}>
        {type.label}
      </MenuItem>
    ))}
  </FormSelect>
);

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
