import { useState } from 'react';
import { Link } from 'react-router-dom';
import { STATUS_COLORS } from '../../lib/theme';
import { cn } from '../../lib/utils';

export function outcomeItems(stats) {
  return [
    ['won', 'Vunnet'],
    ['lost', 'Tapt'],
    ['pending', 'Åpne'],
    ['push', 'Push'],
    ['cashed', 'Cashout'],
  ].map(([key, name]) => ({ key, name, value: stats?.[`${key}_count`] || 0, color: STATUS_COLORS[key] }));
}

function OutcomeRing({ items, total, active, onPreview, linkFor, children }) {
  return (
    <div className="relative mx-auto grid aspect-square w-44 shrink-0 place-items-center min-[380px]:max-sm:w-28 xl:w-48">
      <svg viewBox="0 0 120 120" aria-hidden="true" className="absolute inset-0 h-full w-full -rotate-90">
        <circle cx="60" cy="60" r="51" fill="none" stroke="currentColor" strokeWidth="10" className="text-elevated" />
        {items.map((item, index) => {
          const span = (item.value / total) * 100;
          const start = (items.slice(0, index).reduce((sum, entry) => sum + entry.value, 0) * 100) / total;
          const gap = items.length > 1 ? Math.min(span / 3, 0.68) : 0;
          const highlighted = active?.key === item.key;
          const segment = (
            <circle
              cx="60"
              cy="60"
              r="51"
              fill="none"
              pathLength="100"
              stroke={item.color}
              strokeWidth={highlighted ? 13 : 10}
              strokeDasharray={`${span - gap} 100`}
              strokeDashoffset={-start - gap / 2}
              opacity={!active || highlighted ? 1 : 0.32}
              className="outcome-arc"
              style={{ animationDelay: `${start * 5}ms`, animationDuration: `${span * 5}ms` }}
            />
          );
          return linkFor ? (
            <Link
              key={item.key}
              to={linkFor(item)}
              tabIndex={-1}
              onMouseEnter={() => onPreview(item.key)}
              onMouseLeave={() => onPreview(null)}
            >
              {segment}
            </Link>
          ) : (
            <g key={item.key}>{segment}</g>
          );
        })}
      </svg>
      <div className="relative grid place-items-center">
        <div className={active ? 'opacity-0' : ''}>{children}</div>
        {active && (
          <span key={active.key} aria-hidden="true" className="pointer-events-none absolute animate-enter text-center">
            <span className="block text-3xl font-bold figure" style={{ color: active.color }}>
              {active.value}
            </span>
            <span className="text-xs text-text-secondary">{active.name}</span>
          </span>
        )}
      </div>
    </div>
  );
}

export default function OutcomeBar({ items, linkFor, testId, className, children }) {
  const [preview, setPreview] = useState(null);
  const active = items.find((item) => item.key === preview);
  const total = items.reduce((sum, item) => sum + (item.value || 0), 0);
  const visible = items.filter((item) => item.value > 0);
  const summary = visible.map((item) => `${item.name} ${item.value}`).join(', ');

  return (
    <div className={className} data-testid={testId}>
      {children ? (
        <OutcomeRing items={visible} total={total} active={active} onPreview={setPreview} linkFor={linkFor}>
          {children}
        </OutcomeRing>
      ) : (
        <div
          className="mb-4 flex h-2 w-full gap-[2px] overflow-hidden rounded-full bg-elevated"
          role="img"
          aria-label={total ? `Fordeling: ${summary}` : 'Ingen spill i utvalget'}
        >
          {visible.map((item) => (
            <span
              key={item.key}
              className="h-full first:rounded-l-full last:rounded-r-full transition-[flex-grow] duration-500 ease-out"
              style={{ flexGrow: item.value, flexBasis: 0, backgroundColor: item.color }}
            />
          ))}
        </div>
      )}
      <ul className="space-y-0.5 min-[380px]:max-md:flex-1">
        {items.map((item) => {
          const pct = total ? (item.value / total) * 100 : 0;
          const content = (
            <>
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="h-2 w-2 shrink-0 rounded-[3px]" style={{ backgroundColor: item.color }} />
                <span className="truncate text-[13px] text-text-secondary group-hover:text-text-primary">
                  {item.name}
                </span>
              </span>
              <span className="flex items-baseline gap-3 figure max-sm:gap-1">
                <span className="w-12 text-right text-xs text-text-muted">
                  {pct.toLocaleString('nb-NO', { maximumFractionDigits: 0 })} %
                </span>
                <span className="w-8 text-right text-[13px] max-sm:w-6 font-medium text-text-primary">
                  {item.value}
                </span>
              </span>
            </>
          );
          const rowClass = cn(
            'group flex items-center justify-between gap-3 rounded-md px-1 py-2',
            item.value === 0 && 'text-text-muted'
          );
          return (
            <li key={item.key}>
              {linkFor ? (
                <Link
                  to={linkFor(item)}
                  onMouseEnter={() => setPreview(item.key)}
                  onMouseLeave={() => setPreview(null)}
                  onFocus={() => setPreview(item.key)}
                  onBlur={() => setPreview(null)}
                  className={cn(
                    rowClass,
                    'transition-colors hover:bg-elevated/60',
                    active === item && 'bg-elevated/60'
                  )}
                >
                  {content}
                </Link>
              ) : (
                <div className={rowClass}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
