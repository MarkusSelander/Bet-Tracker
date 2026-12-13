import { ArrowDown, ArrowUp, ChevronDown, LayoutGrid, List, Search } from 'lucide-react';
import { useState } from 'react';
import { ledgerDayLabel } from '../lib/betLedger';
import { formatBetDate, getBetSports, getMatchSummary, getSelectionSummary } from '../lib/betsDisplay';
import { potentialReturn, ticketViewLegs } from '../lib/betTicket';
import { formatCurrency } from '../lib/format';
import { cn } from '../lib/utils';
import BetLegs, { BetProgress } from './BetLegs';
import BetMatchMark, { BetLeague } from './BetMatchMark';
import BookmakerLogo from './BookmakerLogo';
import Money from './ds/Money';
import Segmented from './ds/Segmented';
import StatusBadge from './ds/StatusBadge';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import './BetLedger.css';

const SORT_FIELDS = {
  date: 'Dato',
  sport: 'Sport',
  match: 'Kamp',
  selection: 'Utvalg',
  bookie: 'Bookmaker',
  stake: 'Innsats',
  odds: 'Odds',
  status: 'Status',
  result: 'Resultat',
};

const VIEWS = [
  { value: 'list', icon: List, ariaLabel: 'Listevisning', testId: 'view-list' },
  { value: 'grid', icon: LayoutGrid, ariaLabel: 'Rutenettvisning', testId: 'view-grid' },
];

export function LedgerToolbar({ count, view, onView, sort, onSort, onFind }) {
  const ascending = sort.dir === 'asc';
  return (
    <div className="sticky top-14 z-20 flex items-center justify-between gap-2 border-b border-hairline bg-background/95 py-2 backdrop-blur-md lg:top-0">
      <p className="whitespace-nowrap text-[13px] text-text-secondary figure" aria-live="polite">
        <span className="font-semibold text-text-primary">{count}</span> spill
      </p>
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="max-[365px]:hidden"
          onClick={onFind}
          aria-label="Gå til søk og filtre"
          title="Gå til søk og filtre"
        >
          <Search />
        </Button>
        <div className="flex min-w-0 items-center">
          <span className="hidden whitespace-nowrap text-[13px] text-text-muted sm:inline">Sorter etter</span>
          <Select value={sort.key} onValueChange={(key) => onSort({ ...sort, key })}>
            <SelectTrigger
              aria-label="Sorter etter"
              className="w-auto min-w-0 gap-1 border-0 bg-transparent px-1 [&>span]:truncate"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SORT_FIELDS).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="icon"
            variant="ghost"
            className="shrink-0"
            onClick={() => onSort({ ...sort, dir: ascending ? 'desc' : 'asc' })}
            aria-label={ascending ? 'Sorter synkende' : 'Sorter stigende'}
          >
            {ascending ? <ArrowUp /> : <ArrowDown />}
          </Button>
        </div>
        <Segmented label="Visning" options={VIEWS} value={view} onChange={onView} size="sm" />
      </div>
    </div>
  );
}

function BetResult({ bet, currency }) {
  if (bet.status === 'pending') {
    return (
      <span data-money className="text-text-secondary figure">
        til {formatCurrency(potentialReturn(bet), currency, 0)}
      </span>
    );
  }
  return <Money value={bet.result} currency={currency} signed className="font-semibold" />;
}

function BetSlip({ bet, currency, onOpen, grid, grouped }) {
  const [expanded, setExpanded] = useState(null);
  const detailId = `legs-${bet.bet_id}`;
  const legs = ticketViewLegs(bet);
  const match = getMatchSummary(bet);
  const { primary: selection } = getSelectionSummary(bet);
  const sports = getBetSports(bet);
  const league = !match.isCombo && (bet.league || legs[0]?.league);
  const date = grouped ? bet.time?.slice(0, 5) : formatBetDate(bet.date, bet.time);
  return (
    <article
      data-testid={`${grid ? 'bet-card' : 'bet-row'}-${bet.bet_id}`}
      className={cn(
        'bet-item min-w-0 bg-surface',
        grid && 'panel overflow-hidden transition-colors hover:border-primary/40'
      )}
    >
      <div className="bet-body transition-colors hover:bg-surface-2 focus-within:bg-surface-2">
        <div className="bet-match flex min-w-0 items-center gap-3">
          <BetMatchMark combo={match.isCombo} match={match.primary} data={legs[0] || bet} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-x-2 text-xs text-text-muted">
              {match.prefix && <span className="font-semibold text-accent">{match.prefix}</span>}
              {date && <span className="shrink-0 figure">{date}</span>}
              <BetLeague name={league} data={legs[0] || bet} />
              {sports.length > 0 && <span className="truncate">{sports.join(' · ')}</span>}
            </div>
            <button
              type="button"
              aria-label={`Vis detaljer for ${match.primary || bet.game}`}
              onClick={() => onOpen(bet)}
              className="mt-0.5 block w-full truncate text-left text-sm font-semibold text-text-primary after:absolute after:inset-0"
            >
              {match.primary || bet.game || '—'}
              {match.extraCount > 0 && <span className="ml-1.5 text-accent">+{match.extraCount}</span>}
            </button>
            {match.isCombo && legs.length > 0 ? (
              <button
                type="button"
                aria-expanded={Boolean(expanded)}
                aria-controls={detailId}
                aria-label={`${expanded ? 'Skjul' : 'Vis'} ${legs.length} bein`}
                onClick={() => setExpanded(!expanded)}
                className="relative z-10 -my-1 inline-flex min-h-8 items-center gap-2 text-xs font-semibold text-accent hover:underline"
              >
                <BetProgress bet={bet} />
                <ChevronDown className={cn('h-4 w-4 transition-transform duration-200', expanded && 'rotate-180')} />
              </button>
            ) : (
              <p className="truncate text-[13px] text-text-secondary">{selection || '—'}</p>
            )}
          </div>
        </div>
        <div className="bet-stake text-[13px] text-text-secondary figure">
          <div>
            <span className="text-xs text-text-muted">Innsats </span>
            <Money value={bet.stake} currency={currency} />
          </div>
          <div>
            <span className="text-xs text-text-muted">Odds </span>
            {Number(bet.odds || 0).toFixed(2)}
          </div>
          <div>{bet.bookie && <BookmakerLogo name={bet.bookie} />}</div>
        </div>
        <div className="bet-result flex flex-col items-end gap-1 text-sm">
          <StatusBadge status={bet.status} />
          <BetResult bet={bet} currency={currency} />
        </div>
      </div>
      {match.isCombo && legs.length > 0 && (
        <div id={detailId} className="bet-expand" aria-hidden={!expanded}>
          <div className="min-h-0 overflow-hidden">
            {expanded !== null && (
              <div className="border-t border-hairline bg-sunken/50 px-4 sm:px-5">
                <BetLegs bet={bet} />
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

function DayHeading({ date, day, shown, currency }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-0.5 pb-2.5 pt-4 text-[13px]">
      <h2 className="flex items-baseline gap-2 font-semibold">
        <time dateTime={date}>{ledgerDayLabel(date)}</time>
        <span className="text-xs font-normal text-text-muted">
          {shown < day.count && `${shown} av `}
          {day.count} spill
        </span>
      </h2>
      <span className="flex items-baseline gap-2 text-xs text-text-muted" title="Dagsresultat">
        {day.settled ? (
          <>
            <span className="hidden sm:inline">Dagsresultat</span>
            <Money value={day.result} currency={currency} signed className="text-sm font-semibold" />
          </>
        ) : (
          'Ingen oppgjør'
        )}
      </span>
    </header>
  );
}

export default function BetLedger({ bets, days, currency, onOpen, view }) {
  const grid = view === 'grid';
  const groups = new Map();
  for (const bet of bets) {
    const key = days ? bet.date : '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(bet);
  }
  return (
    <div className="animate-fade-in space-y-1">
      {[...groups].map(([date, rows]) => (
        <section key={date || 'all'} data-testid={date ? `bet-day-${date}` : undefined}>
          {days && <DayHeading date={date} day={days.get(date)} shown={rows.length} currency={currency} />}
          <div
            className={cn(
              grid
                ? 'grid grid-cols-1 items-start gap-3 sm:grid-cols-2 xl:grid-cols-3'
                : 'panel divide-y divide-hairline overflow-hidden',
              !days && 'mt-3'
            )}
          >
            {rows.map((bet) => (
              <BetSlip
                key={bet.bet_id}
                bet={bet}
                currency={currency}
                onOpen={onOpen}
                grid={grid}
                grouped={Boolean(days)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
