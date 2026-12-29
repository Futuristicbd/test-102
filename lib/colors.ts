/** Page colours a campaign can use. All pass WCAG AA with white text. */
export const COLORS = {
  rani: "#C2185B",
  leaf: "#0B7A4B",
  sky: "#0A6BB8",
  brick: "#B93815",
  violet: "#6A35B5",
  ink: "#3B1346",
} as const;
export type Color = keyof typeof COLORS;
export const colorOf = (c: string) => COLORS[c as Color] ?? COLORS.rani;
