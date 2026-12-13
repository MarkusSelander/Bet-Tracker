import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { eachDay } from '../../lib/calendar';
import { calendarPath } from '../../lib/filters';
import { formatSignedCurrency } from '../../lib/format';
import { heatStyle, maxAbs } from '../../lib/tone';
import { cn } from '../../lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { formatLongDate, formatShortDate } from './ChartTooltip';

/**
 * One cell per calendar day in [from, to], tinted by that day's result.
 * Rows come from the summary chart (only days with bets), so missing days are quiet.
 */
export default function HeatStrip({ from, to, rows, currency, todayKey, onPreview }) {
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
    const columns = getComputedStyle(event.currentTarget.parentElement).gridTemplateColumns.split(' ').length;
    const steps = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowUp: -columns,
      ArrowDown: columns,
      Home: -index,
      End: days.length - 1 - index,
    };
    if (!(event.key in steps)) return;
    event.preventDefault();
    const next = Math.min(days.length - 1, Math.max(0, index + steps[event.key]));
    refs.current[next]?.focus();
  };

  return (
    <div className="daily-strip">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="eyebrow">Daglig resultat</span>
        <span className="text-[11px] text-text-muted figure">
          <span className="text-primary">{up}</span> opp · <span className="text-destructive">{down}</span> ned ·{' '}
          {days.length - active.length} uten spill
        </span>
      </div>
      <TooltipProvider delayDuration={80} skipDelayDuration={0}>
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
              ? `${formatLongDate(date)}: ${formatSignedCurrency(value, currency)}, ${row.bets} spill`
              : `${formatLongDate(date)}: ingen spill`;
            return (
              <Tooltip key={date}>
                <TooltipTrigger asChild>
                  <Link
                    ref={(node) => {
                      refs.current[index] = node;
                    }}
                    to={calendarPath({ date, month: date.slice(0, 7) })}
                    aria-label={label}
                    tabIndex={index === days.length - 1 ? 0 : -1}
                    onKeyDown={(event) => focusDay(event, index)}
                    onMouseEnter={() => onPreview(row?.date)}
                    onMouseLeave={() => onPreview(null)}
                    onFocus={() => onPreview(row?.date)}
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
                </TooltipTrigger>
                <TooltipContent side="top" className="border border-border bg-popover text-text-primary shadow-popover">
                  <p className="text-[11px] capitalize text-text-secondary">{formatLongDate(date)}</p>
                  {row?.bets ? (
                    <p className="mt-0.5 text-xs font-medium figure">
                      <span className={value > 0 ? 'text-primary' : value < 0 ? 'text-destructive' : ''}>
                        {formatSignedCurrency(value, currency)}
                      </span>
                      <span className="text-text-muted"> · {row.bets} spill</span>
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs text-text-muted">Ingen spill</p>
                  )}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </TooltipProvider>
      <div className="mt-1.5 flex justify-between text-[11px] text-text-muted figure">
        <span>{formatShortDate(from)}</span>
        <span>{todayKey && to === todayKey ? 'I dag' : formatShortDate(to)}</span>
      </div>
    </div>
  );
}
