import type { Preview } from '@storybook/react-vite'
import CssBaseline from '@mui/material/CssBaseline'
import { Box, Button } from '@mui/material'
import { ThemeProvider } from '@mui/material/styles'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import 'dayjs/locale/fr'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import {
  TouchLayoutProvider,
  useTouchLayout,
  type CardLook,
} from '../src/contexts/TouchLayoutContext'
import { getTheme } from '../src/theme'

/** Same theme switch as the app: the touch theme while touch mode is on. */
const TouchThemed = ({ children }: { children: ReactNode }) => {
  const { isTouchLayout } = useTouchLayout()
  return <ThemeProvider theme={getTheme(isTouchLayout)}>{children}</ThemeProvider>
}

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },

    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: 'todo'
    }
  },
  // Toolbar switches for touch mode and the touch pickers' card look. A story pins them with
  // `globals: { touchLayout: 'on' }` / `globals: { cardLook: 'tiles' }`.
  globalTypes: {
    touchLayout: {
      description: 'Mode tactile',
      toolbar: {
        title: 'Mode tactile',
        icon: 'mobile',
        items: [
          { value: 'off', title: 'Mode classique' },
          { value: 'on', title: 'Mode tactile' },
        ],
        dynamicTitle: true,
      },
    },
    cardLook: {
      description: 'Look des cartes en mode tactile',
      toolbar: {
        title: 'Cartes',
        icon: 'component',
        items: [
          { value: 'cards', title: 'Cartes' },
          { value: 'tiles', title: 'Tuiles' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    touchLayout: 'off',
    cardLook: 'cards',
  },
  decorators: [
    (Story, context) => {
      const isTouchLayout = context.globals.touchLayout === 'on'
      const cardLook: CardLook = context.globals.cardLook === 'tiles' ? 'tiles' : 'cards'
      return (
        <TouchLayoutProvider
          key={`${isTouchLayout}-${cardLook}`}
          initialTouchLayout={isTouchLayout}
          initialCardLook={cardLook}
        >
          <MemoryRouter>
            <TouchThemed>
              <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="fr">
                <CssBaseline />
                <Story />
              </LocalizationProvider>
            </TouchThemed>
          </MemoryRouter>
        </TouchLayoutProvider>
      )
    },
    // Append a submit button to any story that exposes a `formId` arg, so the
    // form can be submitted and its payload logged to the Actions panel.
    // Opt out per-story/meta with `parameters: { formSubmit: false }`.
    (Story, context) => {
      const formId = context.args.formId as string | undefined;
      if (!formId || context.parameters.formSubmit === false) {
        return <Story />;
      }
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
          <Story />
          <Button type="submit" form={formId} variant="contained">
            Submit
          </Button>
        </Box>
      );
    },
  ],
};

export default preview;
