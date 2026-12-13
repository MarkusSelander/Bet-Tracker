import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDisplay } from '../../contexts/DisplayContext';
import { resultCalendar } from '../../lib/analytics';
import { eachDay, monthRange } from '../../lib/calendar';
import { betsPath } from '../../lib/filters';
import { formatSignedCurrency } from '../../lib/format';
import { heatStyle, maxAbs, toneTextClass } from '../../lib/tone';
import { cn } from '../../lib/utils';
import { formatLongDate } from '../ds/ChartTooltip';
import HeatLegend from '../ds/HeatLegend';
import Money from '../ds/Money';
import { EmptyState } from '../ds/Section';
import Segmented from '../ds/Segmented';
import { Button } from '../ui/button';

const MONTHS = [
  'Januar',
  'Februar',
  'Mars',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const WEEK = ['Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn'];
const VIEWS = [
  { value: 'month', label: 'Måneder' },
  { value: 'day', label: 'Dager' },
];

function DailyMap({ month, currency, filters }) {
  const { hidden } = useDisplay();
  const [preview, setPreview] = useState(null);
  const [year, number] = month.key.split('-').map(Number);
  const { dateFrom, dateTo } = monthRange(year, number - 1);
  const offset = (new Date(year, number - 1, 1).getDay() + 6) % 7;
  const active = month.days.get(preview) || [...month.days.values()].at(-1);
  const max = maxAbs([...month.days.values()].map((row) => row.daily_pl));

  return (
    <>
      <div className="grid grid-cols-7 gap-1 text-center text-xs sm:gap-1.5" onMouseLeave={() => setPreview(null)}>
        {WEEK.map((label) => (
          <span key={label} className="pb-1 text-text-muted">
            {label}
          </span>
        ))}
        {eachDay(dateFrom, dateTo).map((date, index) => {
          const day = index + 1;
          const row = month.days.get(date);
          const position = day === 1 ? { gridColumnStart: offset + 1 } : undefined;
          const cell = 'flex h-10 items-center justify-center gap-1 rounded-md border text-[13px] figure sm:h-11';
          if (!row)
            return (
              <span key={date} style={position} className={cn(cell, 'border-transparent text-text-muted')}>
                {day}
              </span>
            );
          const label = [
            formatLongDate(date),
            `${row.bets} spill`,
            !hidden && formatSignedCurrency(row.daily_pl, currency),
          ]
            .filter(Boolean)
            .join(', ');
          return (
            <Link
              key={date}
              style={{ ...position, ...heatStyle(row.daily_pl, max) }}
              className={cn(cell, 'bg-elevated font-semibold', active.date === date && 'ring-1 ring-text-primary')}
              to={betsPath({ ...filters, period: 'custom', from: date, to: date })}
              aria-label={label}
              onFocus={() => setPreview(date)}
              onMouseEnter={() => setPreview(date)}
            >
              {day}
              <span className={toneTextClass(row.daily_pl)} aria-hidden="true">
                {row.daily_pl > 0 ? '+' : row.daily_pl < 0 ? '−' : '='}
              </span>
            </Link>
          );
        })}
      </div>
      <div
        aria-live="polite"
        className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-hairline pt-3 text-[13px]"
      >
        <span className="capitalize">
          {formatLongDate(active.date)} · {active.bets} spill
        </span>
        <Money value={active.daily_pl} currency={currency} signed className="font-semibold" />
        <span className="text-text-secondary">
          Innsats <Money value={active.daily_stake} currency={currency} />
        </span>
      </div>
    </>
  );
}

export default function ResultMap({ data, currency, filters }) {
  const calendar = useMemo(() => resultCalendar(data), [data]);
  const [selection, setSelection] = useState(null);
  const [mode, setMode] = useState(() => (calendar.size === 1 ? 'day' : 'month'));
  if (!calendar.size)
    return <EmptyState title="Ingen spill å vise på kartet" description="Prøv en lengre periode eller færre filtre." />;
  const months = [...calendar.keys()];
  const years = [...new Set(months.map((key) => key.slice(0, 4)))];
  const current = calendar.has(selection) ? selection : months.at(-1);
  const [year, number] = current.split('-');
  const daily = mode === 'day';
  const entries = daily ? months : years;
  const index = entries.indexOf(daily ? current : year);
  const select = (key) => setSelection(daily ? key : months.filter((month) => month.startsWith(key)).at(-1));
  const cells = MONTHS.map((label, i) => ({ label, month: calendar.get(`${year}-${String(i + 1).padStart(2, '0')}`) }));
  const max = maxAbs(cells.map(({ month }) => month?.result));

  return (
    <section className="p-4 sm:p-5" aria-label="Resultatkart" data-testid="analytics-result-map">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            disabled={index <= 0}
            aria-label={daily ? 'Forrige måned med spill' : 'Forrige år med spill'}
            onClick={() => select(entries[index - 1])}
          >
            <ChevronLeft />
          </Button>
          <h2 className="min-w-20 text-center text-sm font-semibold" aria-live="polite">
            {daily ? `${MONTHS[Number(number) - 1]} ${year}` : year}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            disabled={index >= entries.length - 1}
            aria-label={daily ? 'Neste måned med spill' : 'Neste år med spill'}
            onClick={() => select(entries[index + 1])}
          >
            <ChevronRight />
          </Button>
        </div>
        <Segmented size="sm" label="Vis kart per" options={VIEWS} value={mode} onChange={setMode} />
      </div>
      {daily ? (
        <DailyMap month={calendar.get(current)} currency={currency} filters={filters} />
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {cells.map(({ label, month }) => (
            <button
              key={label}
              type="button"
              disabled={!month}
              className="min-w-0 overflow-hidden rounded-lg border border-hairline bg-sunken px-3 py-2.5 text-left text-xs text-text-muted enabled:hover:ring-1 enabled:hover:ring-text-primary"
              style={month ? heatStyle(month.result, max) : undefined}
              onClick={() => {
                setSelection(month.key);
                setMode('day');
              }}
            >
              <span className={cn('flex flex-wrap justify-between gap-1', month && 'text-text-primary')}>
                {label}
                {month && <span>{month.bets} spill</span>}
              </span>
              <span className="mt-1 block truncate text-[15px] font-semibold">
                {month ? (
                  <Money value={month.result} currency={currency} signed digits={currency === 'UNITS' ? 2 : 0} />
                ) : (
                  '–'
                )}
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
        <span>{daily ? 'Velg en dag for å se spillene.' : 'Velg en måned for å se dagene i utvalget.'}</span>
        <HeatLegend />
      </div>
    </section>
  );
}
