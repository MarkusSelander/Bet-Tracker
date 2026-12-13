import { createContext, useContext, useState } from 'react';
import { ReferenceDot, ReferenceLine } from 'recharts';
import { CHART } from '../lib/theme';

const PreviewDate = createContext(null);
const PreviewAction = createContext(null);

// Only the readout and marker subscribe to dates. The chart and date links stay unchanged.
export function ChartPreview({ children }) {
  const [date, setDate] = useState(null);
  return (
    <PreviewAction.Provider value={setDate}>
      <PreviewDate.Provider value={date}>{children}</PreviewDate.Provider>
    </PreviewAction.Provider>
  );
}

export function usePreviewDate() {
  return useContext(PreviewDate);
}

export function useSetPreviewDate() {
  return useContext(PreviewAction);
}

// Recharts passes the current scales and rows to Customized, including on resize.
export function PreviewMarker({ data, xAxisMap, yAxisMap }) {
  const date = usePreviewDate();
  const row = date && data.find((point) => point.date === date);
  if (!row) return null;
  return (
    <g pointerEvents="none">
      <ReferenceLine yAxisId="main" x={date} stroke={CHART.axis} strokeDasharray="3 3" />
      <ReferenceDot
        xAxis={xAxisMap[0]}
        yAxis={yAxisMap.main}
        x={date}
        y={row.cumulative_pl}
        r={5}
        fill={CHART.background}
        stroke={row.cumulative_pl < 0 ? CHART.negative : CHART.positive}
        strokeWidth={2}
      />
    </g>
  );
}
