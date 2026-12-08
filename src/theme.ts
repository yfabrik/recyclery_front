import { frFR as coreFrFR } from "@mui/material/locale";
import {
  createTheme,
  type Components,
  type Theme,
  type ThemeOptions,
} from "@mui/material/styles";
import { frFR as pickersFrFR } from "@mui/x-date-pickers/locales";
import type {} from "@mui/x-date-pickers/themeAugmentation";

const palette: ThemeOptions["palette"] = {
  primary: {
    main: "#2E7D32", // Vert recyclage
    light: "#60AD5E",
    dark: "#1B5E20",
  },

  secondary: {
    main: "#FF8F00", // Orange énergique
    light: "#FFAB40",
    dark: "#E65100",
  },
  background: {
    default: "#F8F9FA",
    paper: "#FFFFFF",
  },
  success: {
    main: "#4CAF50",
  },
  warning: {
    main: "#FF9800",
  },
  error: {
    main: "#F44336",
  },
  info: {
    main: "#2196F3",
  },
};

const sharedComponents: Components<Theme> = {
  MuiButton: {
    styleOverrides: {
      root: {
        textTransform: "none",
        fontWeight: 500,
      },
    },
  },
  MuiCard: {
    styleOverrides: {
      root: {
        boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        borderRadius: 12,
      },
    },
  },
  MuiAppBar: {
    styleOverrides: {
      root: {
        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
      },
    },
  },
};

export const theme = createTheme(
  {
    palette,
    typography: {
      fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
      h1: {
        fontWeight: 700,
        fontSize: "2.5rem",
      },
      h2: {
        fontWeight: 600,
        fontSize: "2rem",
      },
      h3: {
        fontWeight: 600,
        fontSize: "1.75rem",
      },
      h4: {
        fontWeight: 500,
        fontSize: "1.5rem",
      },
      h5: {
        fontWeight: 500,
        fontSize: "1.25rem",
      },
      h6: {
        fontWeight: 500,
        fontSize: "1rem",
      },
    },
    shape: {
      borderRadius: 8,
    },
    components: sharedComponents,
  },
  coreFrFR,
  pickersFrFR,
);

// Every single-line field in touch mode is 76px tall: one line of text (about
// 24px) plus this padding above and below. The padding sits on the text itself so
// that the whole height of the field can be tapped.
const TOUCH_FIELD_HEIGHT = 76;
const TOUCH_FIELD_PADDING_Y = 26;
const touchFieldPadding = `${TOUCH_FIELD_PADDING_Y}px 14px`;

export const touchTheme = createTheme(
  {
    palette,
    typography: {
      fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
      fontSize: 16,
      h1: {
        fontWeight: 700,
        fontSize: "2.9rem",
      },
      h2: {
        fontWeight: 600,
        fontSize: "2.35rem",
      },
      h3: {
        fontWeight: 600,
        fontSize: "2rem",
      },
      h4: {
        fontWeight: 500,
        fontSize: "1.75rem",
      },
      h5: {
        fontWeight: 500,
        fontSize: "1.45rem",
      },
      h6: {
        fontWeight: 500,
        fontSize: "1.2rem",
      },
      button: {
        fontSize: "1rem",
      },
      body1: {
        fontSize: "1.05rem",
      },
      body2: {
        fontSize: "0.95rem",
      },
    },
    shape: {
      borderRadius: 12,
    },
    components: {
      ...sharedComponents,
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 500,
            minHeight: 48,
            padding: "10px 20px",
            fontSize: "1rem",
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            padding: 12,
          },
          sizeMedium: {
            width: 48,
            height: 48,
          },
          sizeLarge: {
            width: 56,
            height: 56,
          },
        },
      },
      MuiToolbar: {
        styleOverrides: {
          root: {
            minHeight: 72,
            "@media (min-width: 600px)": {
              minHeight: 72,
            },
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            minHeight: 56,
            paddingTop: 12,
            paddingBottom: 12,
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            minHeight: 56,
            fontSize: "1rem",
            padding: "12px 20px",
          },
        },
      },
      MuiInputBase: {
        styleOverrides: {
          root: {
            minHeight: 48,
            fontSize: "1.05rem",
          },
          input: {
            padding: touchFieldPadding,
            // Text areas grow with their rows and keep a tighter padding.
            "textarea&": {
              padding: "14px 14px",
            },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            minHeight: 48,
          },
          input: {
            padding: touchFieldPadding,
            "textarea&": {
              padding: "14px 14px",
            },
          },
        },
      },
      MuiPickersOutlinedInput: {
        styleOverrides: {
          sectionsContainer: {
            padding: `${TOUCH_FIELD_PADDING_Y}px 0`,
          },
        },
      },
      MuiAutocomplete: {
        styleOverrides: {
          inputRoot: {
            minHeight: TOUCH_FIELD_HEIGHT,
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            // Centres the label of an empty field in the taller box.
            "&.MuiInputLabel-outlined:not(.MuiInputLabel-shrink)": {
              transform: `translate(14px, ${TOUCH_FIELD_PADDING_Y}px) scale(1)`,
            },
          },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            minHeight: 48,
            paddingTop: 12,
            paddingBottom: 12,
            fontSize: "1.05rem",
          },
        },
      },
      MuiFormControlLabel: {
        styleOverrides: {
          root: {
            marginTop: 4,
            marginBottom: 4,
          },
          label: {
            fontSize: "1.05rem",
          },
        },
      },
    },
  },
  coreFrFR,
  pickersFrFR,
);

export function getTheme(isTouch: boolean) {
  return isTouch ? touchTheme : theme;
}
