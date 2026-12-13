import { ArrowDown, ArrowUp, ChevronRight, ChevronsUpDown, LayoutGrid, List } from 'lucide-react';
import { useState } from 'react';
import {
  formatBetDate,
  getBetSports,
  getMatchSummary,
  getSelectionSummary,
  nextSortState,
  sortTooltip,
} from '../lib/betsDisplay';
import { formatLegKickoff, ticketLegKey } from '../lib/betTicket';
import { formatCurrency } from '../lib/format';
import { cn } from '../lib/utils';
import BetSummary from './BetSummary';
import BookmakerLogo from './BookmakerLogo';
import Money from './ds/Money';
import Segmented from './ds/Segmented';
import StatusBadge from './ds/StatusBadge';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const COLUMNS = [
  { key: 'date', label: 'Dato', width: 'w-[88px]' },
  { key: 'sport', label: 'Sport', width: 'hidden w-[100px] xl:table-cell' },
  { key: 'match', label: 'Kamp' },
  { key: 'selection', label: 'Utvalg', width: 'hidden w-[17%] xl:table-cell' },
  { key: 'bookie', label: 'Bookmaker', width: 'w-[118px]' },
  { key: 'stake', label: 'Innsats', width: 'w-[104px]', right: true },
  { key: 'odds', label: 'Odds', width: 'w-[72px]', right: true },
  { key: 'status', label: 'Status', width: 'w-[135px]', right: true },
];

const VIEWS = [
  { value: 'list', icon: List, ariaLabel: 'Listevisning', testId: 'view-list' },
  { value: 'grid', icon: LayoutGrid, ariaLabel: 'Rutenettvisning', testId: 'view-grid' },
];

export function LedgerToolbar({ count, view, onView, sort, onSort }) {
  const ascending = sort.dir === 'asc';
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-[13px] text-text-secondary figure" aria-live="polite">
        <span className="font-medium text-text-primary">{count}</span> spill
      </p>
      <div className="flex items-center gap-2">
        <div className={cn('flex items-center gap-1', view === 'list' && 'xl:hidden')}>
          <Select value={sort.key} onValueChange={(key) => onSort({ ...sort, key })}>
            <SelectTrigger aria-label="Sorter etter" className="w-auto">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COLUMNS.map(({ key, label }) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onSort({ ...sort, dir: ascending ? 'desc' : 'asc' })}
            aria-label={ascending ? 'Sorter synkende' : 'Sorter stigende'}
          >
            {ascending ? <ArrowUp /> : <ArrowDown />}
          </Button>
        </div>
        <Segmented label="Visning" options={VIEWS} value={view} onChange={onView} />
      </div>
    </div>
  );
}

function BetResult({ bet, currency }) {
  if (bet.status === 'pending') {
    return <span className="text-text-secondary figure">til {formatCurrency(bet.stake * bet.odds, currency, 0)}</span>;
  }
  if (bet.status === 'push') return null;
  const amount = bet.status === 'lost' ? -Math.abs(bet.result ?? bet.stake) : bet.result;
  return <Money value={amount} currency={currency} signed className="font-medium" />;
}

function Sport({ bet }) {
  const sports = getBetSports(bet);
  return (
    <span title={sports.join(', ')}>
      {sports[0] || '—'}
      {sports.length > 1 && ` +${sports.length - 1}`}
    </span>
  );
}

function Legs({ id, legs }) {
  return (
    <ol id={id} className="animate-fade-in divide-y divide-hairline border-l-2 border-border pl-3">
      {legs.map((leg, index) => {
        const meta = [leg.market, leg.outcome, formatLegKickoff(leg.start_time), leg.league, leg.sport];
        return (
          <li
            key={ticketLegKey(leg, index)}
            className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2"
          >
            <div>
              <p className="truncate text-text-primary">{leg.match || `Bein ${index + 1}`}</p>
              <p className="truncate">{meta.filter(Boolean).join(' · ')}</p>
            </div>
            <span className="figure">{leg.odds > 0 && Number(leg.odds).toFixed(2)}</span>
            {leg.status && <StatusBadge status={leg.status} size="sm" />}
          </li>
        );
      })}
    </ol>
  );
}

function BetRow({ bet, currency, onOpen }) {
  const [expanded, setExpanded] = useState(false);
  const legs = bet.legs?.filter(Boolean) || [];
  const detailId = `legs-${bet.bet_id}`;
  const selection = getSelectionSummary(bet);
  return (
    <>
      <tr
        data-testid={`bet-row-${bet.bet_id}`}
        className={cn(
          'relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 px-4 py-3 text-[13px] text-text-secondary transition-colors hover:bg-elevated/50 focus-within:bg-elevated/60 md:table-row md:[&>td]:px-2 md:[&>td]:py-3',
          expanded && 'bg-elevated/30'
        )}
      >
        <td className="truncate figure md:!pl-4">
          {formatBetDate(bet.date)}
          {bet.time && <span className="ml-1 text-text-muted md:ml-0 md:block">{bet.time.slice(0, 5)}</span>}
          <span className="max-[360px]:hidden md:hidden">
            {' '}
            · <Sport bet={bet} />
          </span>
        </td>
        <td className="hidden truncate xl:table-cell">
          <Sport bet={bet} />
        </td>
        <td className="col-span-2 row-start-2">
          <div className="flex items-center gap-1.5">
            {legs.length > 1 && (
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={detailId}
                aria-label={`${expanded ? 'Skjul' : 'Vis'} ${legs.length} bein`}
                onClick={() => setExpanded(!expanded)}
                className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border hover:bg-elevated hover:text-text-primary"
              >
                <ChevronRight className={cn('h-4 w-4 transition-transform', expanded && 'rotate-90')} />
              </button>
            )}
            <button
              type="button"
              aria-label={`Vis detaljer for ${getMatchSummary(bet).primary || bet.game}`}
              onClick={() => onOpen(bet)}
              className="min-w-0 flex-1 text-left after:absolute after:inset-0"
            >
              <BetSummary
                bet={bet}
                className="[&>p:first-child]:font-medium [&>p:last-child]:text-[13px] xl:[&>p:last-child]:hidden"
              />
              <span className="hidden truncate md:block xl:hidden">
                <Sport bet={bet} />
              </span>
            </button>
          </div>
        </td>
        <td className="hidden truncate xl:table-cell" title={selection.primary}>
          {selection.primary || '—'}
          {selection.extraCount > 0 && ' og mer'}
        </td>
        <td className="col-start-2 row-start-3 text-right md:text-left">
          <BookmakerLogo name={bet.bookie} />
        </td>
        <td className="col-start-1 row-start-3 md:text-right">
          <Money value={bet.stake} currency={currency} />
          <span className="figure md:hidden"> @ {Number(bet.odds || 0).toFixed(2)}</span>
        </td>
        <td className="hidden text-right figure md:table-cell">{Number(bet.odds || 0).toFixed(2)}</td>
        <td className="col-start-2 row-start-1 md:!pr-4">
          <div className="flex items-center justify-end gap-2 md:flex-col md:items-end md:gap-1">
            <BetResult bet={bet} currency={currency} />
            <StatusBadge status={bet.status} size="sm" />
          </div>
        </td>
      </tr>
      {expanded && legs.length > 1 && (
        <tr className="block bg-elevated/30 md:table-row">
          <td
            colSpan={COLUMNS.length}
            className="block px-4 py-2 text-[13px] text-text-secondary md:table-cell md:pl-8"
          >
            <Legs id={detailId} legs={legs} />
          </td>
        </tr>
      )}
    </>
  );
}

export default function BetLedger({ bets, currency, onOpen, sort, onSort, view }) {
  if (view === 'grid') {
    return (
      <div className="ledger-grid grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {bets.map((bet) => (
          <button
            key={bet.bet_id}
            type="button"
            data-testid={`bet-card-${bet.bet_id}`}
            aria-label={`Vis detaljer for ${getMatchSummary(bet).primary || bet.game}`}
            onClick={() => onOpen(bet)}
            className="panel min-w-0 p-4 text-left text-[13px] text-text-secondary transition-colors hover:border-border hover:bg-surface-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate figure">
                {formatBetDate(bet.date, bet.time)} · <Sport bet={bet} />
              </span>
              <StatusBadge status={bet.status} size="sm" />
            </div>
            <BetSummary bet={bet} className="my-4 [&>p:first-child]:font-medium [&>p:last-child]:text-[13px]" />
            <div className="flex flex-wrap items-end justify-between gap-3 border-t border-hairline pt-3">
              <BookmakerLogo name={bet.bookie} />
              <div className="ml-auto text-right figure">
                <p>
                  <Money value={bet.stake} currency={currency} /> @ {Number(bet.odds || 0).toFixed(2)}
                </p>
                <BetResult bet={bet} currency={currency} />
              </div>
            </div>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="panel animate-fade-in overflow-hidden">
      <table className="block w-full table-fixed text-left md:table" aria-label="Spill">
        <thead className="hidden border-b border-hairline bg-sunken/60 md:table-header-group">
          <tr>
            {COLUMNS.map(({ key, label, width, right }) => {
              const active = key === sort.key;
              const Icon = !active ? ChevronsUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
              return (
                <th
                  key={key}
                  scope="col"
                  aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={cn('px-2 first:pl-4 last:pr-4', width, right && 'text-right')}
                >
                  <button
                    type="button"
                    onClick={() => onSort(nextSortState(sort.key, sort.dir, key))}
                    title={
                      key === 'date' && sort.dir === 'desc'
                        ? 'Klikk for å sortere stigende'
                        : sortTooltip(sort.key, sort.dir, key)
                    }
                    className={cn(
                      'inline-flex h-10 items-center gap-1 text-[13px] font-medium text-text-secondary hover:text-text-primary',
                      active && 'text-text-primary',
                      right && 'flex-row-reverse'
                    )}
                  >
                    {label}
                    <Icon className={cn('h-3 w-3', active ? 'text-primary' : 'opacity-50')} />
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="block divide-y divide-hairline md:table-row-group">
          {bets.map((bet) => (
            <BetRow key={bet.bet_id} bet={bet} currency={currency} onOpen={onOpen} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
