/** The screens the touch layout is built for. */
export const VIEWPORTS = {
  kiosk: { name: "Kiosque 1280×800", width: 1280, height: 800 },
  tabletPortrait: { name: "Tablette portrait 768×1024", width: 768, height: 1024 },
} as const;

/** For `parameters.viewport.options`: a story then picks one with `globals.viewport`. */
export const VIEWPORT_OPTIONS = Object.fromEntries(
  Object.entries(VIEWPORTS).map(([key, { name, width, height }]) => [
    key,
    { name, styles: { width: `${width}px`, height: `${height}px` } },
  ]),
);
