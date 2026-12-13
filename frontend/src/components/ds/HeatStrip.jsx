import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useDisplay } from '../../contexts/DisplayContext';
import { eachDay } from '../../lib/calendar';
import { calendarPath } from '../../lib/filters';
import { formatSignedCurrency } from '../../lib/format';
import { heatStyle, maxAbs } from '../../lib/tone';
import { cn } from '../../lib/utils';
import { usePreviewDate, useSetPreviewDate } from '../ChartPreview';
import { formatLongDate, formatShortDate } from './ChartTooltip';

function DailySummary({ byDate, currency, up, down, empty }) {
  const date = usePreviewDate();
  const { hidden } = useDisplay();
  if (date) {
    const row = byDate[date];
    return (
      <div data-testid="daily-preview" className="flex items-center justify-between gap-2 text-xs leading-4 figure">
        <span className="daily-label truncate capitalize text-text-secondary">{formatLongDate(date)}</span>
        <span className="daily-short whitespace-nowrap text-text-secondary">{formatShortDate(date)}</span>
        {row?.bets ? (
          <span className="whitespace-nowrap">
            <span className={row.daily_pl > 0 ? 'text-primary' : row.daily_pl < 0 ? 'text-destructive' : ''}>
              {hidden ? '•••' : formatSignedCurrency(row.daily_pl, currency)}
            </span>
            <span className="text-text-muted"> · {row.bets} spill</span>
          </span>
        ) : (
          <span className="text-text-muted">Ingen spill</span>
        )}
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-1">
      <span className="eyebrow daily-heading">Daglig resultat</span>
      <span className="eyebrow daily-compact">Dager</span>
      <span className="text-[11px] leading-4 text-text-muted figure">
        <span className="text-primary">{up}</span> opp · <span className="text-destructive">{down}</span> ned · {empty}{' '}
        uten spill
      </span>
    </div>
  );
}

/**
 * One cell per calendar day in [from, to], tinted by that day's result.
 * Rows come from the summary chart (only days with bets), so missing days are quiet.
 */
export default function HeatStrip({ from, to, rows, currency, todayKey }) {
  const onPreview = useSetPreviewDate();
  const { hidden } = useDisplay();
  const byDate = useMemo(() => {
    const map = {};
    (rows || []).forEach((row) => {
      if (row?.date) map[row.date] = row;
    });
    return map;
  }, [rows]);
  const days = useMemo(() => eachDay(from, to), [from, to]);
  const max = maxAbs(days.map((date) => byDate[date]?.daily_pl));
  const active = days.filter((date) => byDate[date]?.bets);
  const up = active.filter((date) => byDate[date].daily_pl > 0).length;
  const down = active.filter((date) => byDate[date].daily_pl < 0).length;
  const refs = useRef([]);

  if (!days.length) return null;

  const focusDay = (event, index) => {
    if (event.key === 'Escape') {
      onPreview(null);
      return;
    }
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    const columns =
      event.key === 'ArrowUp' || event.key === 'ArrowDown'
        ? getComputedStyle(event.currentTarget.parentElement).gridTemplateColumns.split(' ').length
        : 0;
    const steps = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowUp: -columns,
      ArrowDown: columns,
      Home: -index,
      End: days.length - 1 - index,
    };
    event.preventDefault();
    const next = Math.min(days.length - 1, Math.max(0, index + steps[event.key]));
    refs.current[next]?.focus();
  };

  return (
    <div className="daily-strip">
      <div className="mb-2 min-h-4">
        <DailySummary byDate={byDate} currency={currency} up={up} down={down} empty={days.length - active.length} />
      </div>
      <div
        className={cn(
          'grid gap-[3px]',
          days.length === 7 ? 'grid-cols-7' : 'daily-grid grid-cols-10',
          days.length <= 30 && 'daily-bars'
        )}
        key={from}
        data-testid="heat-strip"
      >
        {days.map((date, index) => {
          const row = byDate[date];
          const value = row?.daily_pl || 0;
          const heat = heatStyle(value, max, { floor: 0.12, ceil: 0.35 });
          const isToday = date === todayKey;
          const label = row?.bets
            ? `${formatLongDate(date)}: ${hidden ? 'skjult resultat' : formatSignedCurrency(value, currency)}, ${row.bets} spill`
            : `${formatLongDate(date)}: ingen spill`;
          return (
            <Link
              key={date}
              ref={(node) => {
                refs.current[index] = node;
              }}
              to={calendarPath({ date, month: date.slice(0, 7) })}
              aria-label={label}
              tabIndex={index === days.length - 1 ? 0 : -1}
              onKeyDown={(event) => focusDay(event, index)}
              onMouseEnter={() => onPreview(date)}
              onMouseLeave={() => onPreview(null)}
              onFocus={() => onPreview(date)}
              onBlur={() => onPreview(null)}
              aria-current={isToday ? 'date' : undefined}
              className="daily-cell"
              style={{ '--delay': `${Math.round((index / days.length) * 250)}ms` }}
            >
              <span
                aria-hidden="true"
                data-sign={value > 0 ? 'up' : value < 0 ? 'down' : 'zero'}
                className="daily-fill"
                style={{
                  '--tint': heat?.backgroundColor ?? (row?.bets ? 'rgb(var(--elevated))' : undefined),
                  '--edge': heat?.borderColor,
                  '--size': `${max ? (Math.abs(value) / max) * 48 : 0}%`,
                }}
              />
              <span aria-hidden="true" className={cn('relative', !row?.bets && 'text-text-muted')}>
                {Number(date.slice(-2))}
              </span>
            </Link>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-text-muted figure">
        <span>{formatShortDate(from)}</span>
        <span>{todayKey && to === todayKey ? 'I dag' : formatShortDate(to)}</span>
      </div>
    </div>
  );
}
