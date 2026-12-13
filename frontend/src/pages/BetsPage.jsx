import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, Plus, SearchX } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import BetFilters from '../components/BetFilters';
import BetLedger, { LedgerToolbar } from '../components/BetLedger';
import BetSavedFilters from '../components/BetSavedFilters';
import BetTicketDialog from '../components/BetTicketDialog';
import { Metric, MetricRail } from '../components/ds/Metric';
import Money from '../components/ds/Money';
import { EmptyState } from '../components/ds/Section';
import PageHeader from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { summarizeLedger } from '../lib/betLedger';
import { betOrders } from '../lib/betsDisplay';
import { toCreatePayload, toUpdatePayload } from '../lib/betTicket';
import { filterBets, parseFilters, toBetsApiSearch } from '../lib/filters';
import { formatCurrency } from '../lib/format';
import { useBets } from '../lib/queries';
import { fetchJson, invalidateTrackerData, queryKeys } from '../lib/queryClient';

const PAGE_SIZE = 20;
const EMPTY = [];

function BetMetrics({ totals, count, currency, onPending }) {
  const { open, openStake, potential } = totals;
  return (
    <div data-testid="bets-kpis">
      <MetricRail
        columns="md:grid-cols-4"
        className="max-md:[&>*]:p-3 max-md:[&>*>span:nth-child(2)]:my-1 max-md:[&>*>span:nth-child(2)]:text-lg max-sm:[&_svg]:hidden"
      >
        <Metric
          label="Resultat"
          value={<Money value={totals.result} currency={currency} signed />}
          hint={`${count - open} oppgjort`}
        />
        <Metric
          label="Innsats"
          value={<Money value={totals.stake} currency={currency} />}
          hint={`Fordelt på ${count} spill`}
        />
        <Metric
          label="Åpne spill"
          testId="kpi-active-bets"
          value={open}
          hint={
            <span data-money data-testid="kpi-active-stake">
              {formatCurrency(openStake, currency)} i spill
            </span>
          }
          onClick={onPending}
          ariaLabel={`${open} åpne spill. Filtrer på åpne spill.`}
        />
        <Metric
          label="Mulig gevinst"
          testId="kpi-potential"
          value={<Money value={potential} currency={currency} signed />}
          hint={<span data-money>Utbetaling {formatCurrency(openStake + potential, currency, 0)}</span>}
          onClick={onPending}
        />
      </MetricRail>
    </div>
  );
}

function Pagination({ page, pages, onChange }) {
  return (
    <nav className="mt-4 flex flex-wrap items-center justify-between gap-2" aria-label="Spillsider">
      <Button variant="secondary" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label="Forrige side">
        <ChevronLeft />
        <span className="hidden sm:inline">Forrige</span>
      </Button>
      <div className="flex items-center gap-1">
        {Array.from({ length: pages }, (_, i) => i + 1).map((n) => {
          if (n !== 1 && n !== pages && Math.abs(n - page) > 1) {
            return Math.abs(n - page) === 2 ? (
              <span key={n} className="text-text-muted">
                …
              </span>
            ) : null;
          }
          return (
            <Button
              key={n}
              variant={page === n ? 'secondary' : 'ghost'}
              size="icon"
              className="w-auto min-w-7 px-1.5 figure sm:min-w-9"
              aria-current={page === n ? 'page' : undefined}
              aria-label={`Side ${n}`}
              onClick={() => onChange(n)}
            >
              {n}
            </Button>
          );
        })}
      </div>
      <Button variant="secondary" onClick={() => onChange(page + 1)} disabled={page === pages} aria-label="Neste side">
        <span className="hidden sm:inline">Neste</span>
        <ChevronRight />
      </Button>
    </nav>
  );
}

export default function BetsPage() {
  const { user } = useOutletContext();
  const currency = user?.currency || 'NOK';
  const client = useQueryClient();
  const [search, setSearch] = useSearchParams();
  const filters = useMemo(() => parseFilters(search), [search]);
  const apiSearch = toBetsApiSearch(filters);
  const query = useBets(apiSearch);
  const bets = query.data || EMPTY;
  const [sort, setSort] = useState({ key: 'date', dir: 'desc' });
  const orders = useMemo(() => betOrders(bets, sort.key), [bets, sort.key]);
  const ordered = orders[sort.dir];
  const filtered = useMemo(() => filterBets(ordered, filters), [ordered, filters]);
  const totals = useMemo(() => summarizeLedger(filtered), [filtered]);
  const filterInput = useRef(null);
  const [view, setView] = useState('list');
  const [requestedPage, setPage] = useState(1);
  const ledger = useRef(null);
  const pages = Math.ceil(filtered.length / PAGE_SIZE);
  const page = Math.min(requestedPage, pages);
  const [dialog, setDialog] = useState(null);
  const ticket = search.get('new') === '1' ? { mode: 'create' } : dialog;
  const saving = useRef(false);
  const loading = query.isPending;
  const hasFilters = Boolean(apiSearch || filters.q || filters.period === 'custom');

  function patchFilters(patch) {
    const next = new URLSearchParams(search);
    if ('period' in patch && patch.period !== 'custom') {
      next.delete('from');
      next.delete('to');
    }
    Object.entries(patch).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    setSearch(next, { replace: true });
    setPage(1);
  }

  function replaceFilters(params = '') {
    setSearch(params, { replace: true });
    setPage(1);
  }

  function changeSort(next) {
    if (ledger.current?.getBoundingClientRect().top < 0) ledger.current.scrollIntoView({ block: 'start' });
    setSort(next);
    setPage(1);
  }

  const openCreate = () => setDialog({ mode: 'create' });
  const closeTicket = () => {
    setDialog(null);
    if (search.has('new')) patchFilters({ new: '' });
  };

  async function saveBet(values) {
    if (saving.current) return;
    saving.current = true;
    const edit = ticket.mode === 'edit';
    try {
      await fetchJson(edit ? `/api/bets/${encodeURIComponent(ticket.bet.bet_id)}` : '/api/bets', {
        method: edit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(edit ? toUpdatePayload(values) : toCreatePayload(values)),
      });
      toast.success(edit ? 'Spill oppdatert' : 'Spill lagt til');
      closeTicket();
      invalidateTrackerData(client);
    } catch {
      toast.error('Kunne ikke lagre spill');
    } finally {
      saving.current = false;
    }
  }

  async function deleteBet(bet) {
    if (!window.confirm(`Slette spillet «${bet.game}»?`)) return;
    try {
      await fetchJson(`/api/bets/${encodeURIComponent(bet.bet_id)}`, { method: 'DELETE' });
      toast.success('Spill slettet');
      closeTicket();
      invalidateTrackerData(client);
    } catch {
      toast.error('Kunne ikke slette spill');
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Spill"
        testId="bets-title"
        action={
          <>
            <BetSavedFilters
              key={user?.user_id || user?.email}
              user={user}
              filters={filters}
              onApply={replaceFilters}
            />
            <Button data-testid="add-bet-btn" onClick={openCreate}>
              <Plus />
              Nytt spill
            </Button>
          </>
        }
      />

      <BetFilters
        filters={filters}
        bets={client.getQueryData(queryKeys.bets('')) || bets}
        onChange={patchFilters}
        input={filterInput}
        onClear={() => replaceFilters()}
      />

      {query.isError && (
        <div role="alert" className="panel flex flex-wrap items-center gap-3 p-4 text-sm">
          <AlertCircle className="h-4 w-4 text-destructive" />
          <span>{query.data ? 'Kunne ikke oppdatere spill. Viser lagrede data.' : 'Kunne ikke laste spill.'}</span>
          <Button variant="secondary" className="ml-auto" disabled={query.isFetching} onClick={() => query.refetch()}>
            Prøv igjen
          </Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-5" aria-busy="true" aria-label="Laster spill">
          <div className="skeleton h-28" />
          <div className="skeleton h-10" />
          <div className="skeleton h-80" />
        </div>
      ) : filtered.length ? (
        <>
          <BetMetrics
            count={filtered.length}
            totals={totals}
            currency={currency}
            onPending={() => patchFilters({ status: filters.status === 'pending' ? '' : 'pending' })}
          />
          <section
            className="report-grid scroll-mt-16 lg:scroll-mt-0"
            ref={ledger}
            aria-label="Spilliste"
            aria-busy={query.isPlaceholderData}
          >
            <LedgerToolbar
              count={filtered.length}
              onFind={() => {
                filterInput.current?.scrollIntoView({ block: 'center' });
                filterInput.current?.focus({ preventScroll: true });
              }}
              view={view}
              onView={setView}
              sort={sort}
              onSort={changeSort}
            />
            <BetLedger
              key={`${view}-${sort.key}-${sort.dir}-${page}-${apiSearch}`}
              bets={filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
              currency={currency}
              onOpen={(bet) => setDialog({ mode: 'view', bet })}
              days={sort.key === 'date' ? totals.days : null}
              view={view}
            />
            {pages > 1 && (
              <Pagination
                page={page}
                pages={pages}
                onChange={(next) => {
                  setPage(next);
                  ledger.current?.scrollIntoView({ block: 'start' });
                }}
              />
            )}
          </section>
        </>
      ) : query.isPlaceholderData ? (
        <p role="status" className="text-sm text-text-secondary">
          Oppdaterer spill…
        </p>
      ) : (
        !query.isError && (
          <EmptyState
            className="panel"
            icon={hasFilters ? SearchX : Inbox}
            title={hasFilters ? 'Ingen spill passer til søket' : 'Ingen spill ennå'}
            description={
              hasFilters
                ? 'Prøv et annet søk eller velg færre filtre.'
                : 'Legg inn ditt første spill for å følge resultatene dine.'
            }
            action={
              <Button variant="secondary" onClick={hasFilters ? () => replaceFilters() : openCreate}>
                {hasFilters ? 'Nullstill søk og filtre' : 'Legg til spill'}
              </Button>
            }
          />
        )
      )}

      <BetTicketDialog
        open={Boolean(ticket)}
        mode={ticket?.mode}
        bet={ticket?.bet}
        currency={currency}
        onOpenChange={(open) => {
          if (!open) closeTicket();
        }}
        onRequestEdit={() => setDialog({ ...ticket, mode: 'edit' })}
        onDelete={deleteBet}
        onSubmit={saveBet}
      />
    </div>
  );
}
