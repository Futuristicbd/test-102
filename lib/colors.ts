/** Page colours a campaign can use. All pass WCAG AA with white text. */
export const COLORS = {
  cobalt: "#2440E6",
  forest: "#0F6B4F",
  crimson: "#B4233C",
  plum: "#7A2E63",
  ocean: "#0B6684",
  ink: "#12172B",
} as const;
export type Color = keyof typeof COLORS;
export const DEFAULT_COLOR: Color = "cobalt";
export const colorOf = (c: string) => COLORS[c as Color] ?? COLORS[DEFAULT_COLOR];
