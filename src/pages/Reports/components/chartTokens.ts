/**
 * Shared chart styling for the reports screens.
 *
 * The original code carried two ad-hoc colour arrays that were both
 * near-identical ramps of one blue, which made adjacent pie slices and grouped
 * bars hard to tell apart. These palettes sit on the lightened navy from
 * reports.theme.css but keep enough hue separation to read as categorical
 * series. Keep the navy values here in step with --ui-navy-800 and -600.
 */

/** Categorical series: distinguishable hues for projects, tasks, people. */
export const CHART_SERIES = [
  "#1f4d87",
  "#3a79c2",
  "#0f9b8e",
  "#e8a33d",
  "#8a5cd1",
  "#d9534f",
  "#5c8a3a",
  "#c2577f",
] as const;

/** Gradient stops for the single-series bar fill. */
export const BAR_GRADIENT = { from: "#2a62a6", to: "#4f8ed0" } as const;

/** Faint navy wash drawn behind the hovered bar. */
export const CHART_CURSOR = "rgba(58, 121, 194, 0.08)";

export const CHART_GRID = "#e8edf5";

const CHART_AXIS = "#8a93a3";

export const axisTick = {
  fill: CHART_AXIS,
  fontSize: 11,
} as const;

export const seriesColor = (index: number): string =>
  CHART_SERIES[index % CHART_SERIES.length];

/** Compact hour label: 7.5 stays 7.5, 8.0 becomes 8. */
export const formatHours = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(1);

/** Keeps long names from blowing out axes and legends. */
export const truncate = (value: string, max = 18): string =>
  value.length > max ? `${value.slice(0, max - 1)}…` : value;
