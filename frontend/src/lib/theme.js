// Recharts needs literal colors; keep these in step with the tokens in index.css.
export const CHART = {
  positive: '#45E6AD',
  positiveSoft: '#6CEAC4',
  negative: '#F06A72',
  negativeSoft: '#FF9EA3',
  info: '#74AAFF',
  warning: '#F2B84B',
  neutral: '#95A3AA',
  grid: '#253030',
  axis: '#8F9EA5',
  zero: '#3A4A52',
  surface: '#121919',
  background: '#0B0F0F',
  text: '#F2F5F4',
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
