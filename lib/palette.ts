/**
 * Validated categorical palette (light mode) — assign by fixed slot order,
 * never cycled. Entities (teams, members) get a stable slot by list position;
 * anything past 8 folds into "Other" (gray).
 */
export const SERIES = [
  "#2a78d6", // 1 blue
  "#1baf7a", // 2 aqua
  "#eda100", // 3 yellow
  "#008300", // 4 green
  "#4a3aa7", // 5 violet
  "#e34948", // 6 red
  "#e87ba4", // 7 magenta
  "#eb6834", // 8 orange
] as const;

export const OTHER_COLOR = "#898781";

export const seriesColor = (index: number) =>
  index < SERIES.length ? SERIES[index] : OTHER_COLOR;

export const INK = {
  primary: "#0b0b0b",
  secondary: "#52514e",
  muted: "#898781",
  gridline: "#e1e0d9",
  surface: "#fcfcfb",
};
