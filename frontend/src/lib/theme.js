// SVG attributes resolve these variables when the user switches themes.
export const CHART = {
  positive: 'rgb(var(--primary))',
  positiveSoft: 'rgb(var(--primary-strong))',
  negative: 'rgb(var(--destructive))',
  negativeSoft: 'rgb(var(--destructive-strong))',
  info: 'rgb(var(--accent))',
  warning: 'rgb(var(--warning))',
  neutral: 'rgb(var(--text-muted))',
  grid: 'rgb(var(--hairline))',
  axis: 'rgb(var(--text-muted))',
  zero: 'rgb(var(--border))',
  surface: 'rgb(var(--surface))',
  background: 'rgb(var(--background))',
  text: 'rgb(var(--text-primary))',
};

export const STATUS_COLORS = {
  won: CHART.positive,
  lost: CHART.negative,
  push: CHART.neutral,
  cashed: CHART.warning,
  pending: CHART.info,
};

export const AXIS_TICK = {
  fill: CHART.axis,
  fontSize: 11,
  fontFamily: 'Inter Variable, ui-sans-serif, sans-serif',
};
