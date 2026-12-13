import { Search, SlidersHorizontal, X } from 'lucide-react';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ODDS_RANGES } from '../lib/filters';
import { STATUS_LABELS, TICKET_TYPE_LABELS } from '../lib/format';
import { Kbd } from './ds/Section';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const PERIODS = {
  7: '7 dager',
  30: '30 dager',
  90: '90 dager',
  365: '365 dager',
  custom: 'Egen periode',
};

const FIELDS = [
  { key: 'period', label: 'Dato', all: 'Alle datoer', labels: PERIODS, testId: 'filter-date' },
  { key: 'status', label: 'Status', all: 'Alle statuser', labels: STATUS_LABELS },
  { key: 'sport', label: 'Sport', all: 'Alle sporter' },
  { key: 'bookie', label: 'Bookmaker', all: 'Alle bookmakere' },
  { key: 'tipster', label: 'Tipster', all: 'Alle tipstere' },
  { key: 'league', label: 'Liga', all: 'Alle ligaer' },
  { key: 'ticketType', label: 'Type', all: 'Alle typer', labels: TICKET_TYPE_LABELS },
  { key: 'oddsRange', label: 'Odds', all: 'Alle odds' },
];

const FilterSelect = memo(({ field, options, value, onChange }) => {
  const { key, label, all, labels, testId } = field;
  const active = Boolean(value && value !== 'all');
  const display = active ? labels?.[value] || value : label;
  return (
    <Select value={value || 'all'} onValueChange={(next) => onChange({ [key]: next === 'all' ? '' : next })}>
      <SelectTrigger
        className="h-10 min-w-0 text-text-secondary data-[active=true]:border-primary/40 data-[active=true]:bg-primary/[0.06] data-[active=true]:text-text-primary max-sm:gap-1 max-sm:px-2 [&>span]:truncate"
        data-testid={testId || `filter-${key}`}
        data-active={active}
        aria-label={active ? `${label}: ${display}` : label}
      >
        <SelectValue>{key === 'period' && value === 'custom' ? 'Periode' : display}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{all}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {labels?.[option] || option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
});
FilterSelect.displayName = 'FilterSelect';

export default function BetFilters({ filters, bets, onChange, onClear }) {
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState(filters.q);
  const [previousQuery, setPreviousQuery] = useState(filters.q);
  const input = useRef(null);
  if (previousQuery !== filters.q) {
    setPreviousQuery(filters.q);
    setSearch(filters.q);
  }

  // Router updates are transitions. Keep keystrokes synchronous while the list and URL catch up.
  useEffect(() => {
    if (search === filters.q) return undefined;
    const timer = setTimeout(() => onChange({ q: search }), 120);
    return () => clearTimeout(timer);
  }, [search, filters.q, onChange]);

  const active = FIELDS.filter(({ key }) => filters[key] && filters[key] !== 'all');
  const advanced = FIELDS.slice(2);
  const moreCount = advanced.filter((field) => active.includes(field)).length;
  const options = useMemo(() => {
    const values = (key, extra = []) =>
      [...new Set([...extra, ...bets.map((bet) => bet[key])].filter((v) => v && v !== 'all'))].sort();
    return {
      period: Object.keys(PERIODS),
      status: Object.keys(STATUS_LABELS),
      sport: values('sport'),
      bookie: values('bookie'),
      tipster: values('tipster'),
      league: values('league'),
      ticketType: values('ticket_type', Object.keys(TICKET_TYPE_LABELS)),
      oddsRange: ODDS_RANGES,
    };
  }, [bets]);

  useEffect(() => {
    const focusSearch = (event) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target.closest?.('input, textarea, select, [contenteditable], [role="listbox"], [role="dialog"]'))
        return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  const select = (field) => (
    <FilterSelect
      key={field.key}
      field={field}
      options={options[field.key]}
      value={filters[field.key]}
      onChange={onChange}
    />
  );

  return (
    <section aria-label="Filtre" className="space-y-3">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_8rem_auto]">
        <div className="relative col-span-3 sm:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <Input
            ref={input}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Søk i spill"
            aria-label="Søk i spill"
            aria-keyshortcuts="/"
            className="h-10 pl-9 pr-10"
            data-testid="bets-search"
          />
          {search ? (
            <Button
              className="absolute right-0 top-0 h-10 w-10"
              size="icon"
              variant="ghost"
              aria-label="Tøm søk"
              onClick={() => {
                setSearch('');
                onChange({ q: '' });
                input.current?.focus();
              }}
            >
              <X />
            </Button>
          ) : (
            <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 sm:block">
              <Kbd>/</Kbd>
            </span>
          )}
        </div>
        {FIELDS.slice(0, 2).map(select)}
        <Button
          variant="secondary"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-controls="more-filters"
          className="h-10 max-sm:px-3"
        >
          <SlidersHorizontal className="max-[360px]:hidden" />
          <span className="sm:hidden">Filtre</span>
          <span className="hidden sm:inline">{expanded ? 'Færre filtre' : 'Flere filtre'}</span>
          {moreCount ? <span className="text-primary figure">{moreCount}</span> : null}
        </Button>
      </div>

      {filters.period === 'custom' && (
        <div className="grid max-w-xl grid-cols-1 gap-2 min-[360px]:grid-cols-2">
          {['from', 'to'].map((key) => (
            <div key={key} className="min-w-0">
              <Label htmlFor={`date-${key}`} className="mb-1.5 block text-[13px] text-text-secondary">
                {key === 'from' ? 'Fra dato' : 'Til dato'}
              </Label>
              <Input
                id={`date-${key}`}
                type="date"
                className="min-w-0 px-2"
                min={key === 'to' ? filters.from : undefined}
                max={key === 'from' ? filters.to : undefined}
                value={filters[key]}
                onChange={(event) => onChange({ [key]: event.target.value })}
              />
            </div>
          ))}
        </div>
      )}

      {expanded && (
        <div id="more-filters" className="grid animate-fade-in grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {advanced.map(select)}
        </div>
      )}

      {active.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Aktive filtre">
          {active.map(({ key, label, labels }) => {
            const value = labels?.[filters[key]] || filters[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChange({ [key]: '' })}
                aria-label={`Fjern filter ${label}: ${value}`}
                className="inline-flex h-8 min-w-0 max-w-full items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2 text-[13px] hover:bg-elevated"
              >
                <span className="text-text-muted">{label}</span>
                <span className="truncate">{value}</span>
                <X className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
              </button>
            );
          })}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch('');
              onClear();
            }}
            className="text-[13px]"
          >
            Nullstill
          </Button>
        </div>
      )}
    </section>
  );
}
