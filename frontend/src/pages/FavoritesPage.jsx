import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Check, ChevronDown, Plus, Search, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '../components/BetMatchMark';
import { EmptyState, LoadError, Panel, SectionHeader } from '../components/ds/Section';
import FixtureBoard from '../components/FixtureBoard';
import PageHeader from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { useFavoriteTeams, useFavoriteToday } from '../lib/queries';
import { fetchJson, queryKeys } from '../lib/queryClient';

const SPORT_LABEL = { football: 'Fotball', tennis: 'Tennis' };

function favoriteId(team) {
  return `${team.kind}-${team.sofascore_id}`;
}

function FavoriteBadge({ id, name, league = false }) {
  const type = league ? 'unique-tournament' : 'team';
  const src = Number.isSafeInteger(id) && id > 0 ? `https://img.sofascore.com/api/v1/${type}/${id}/image` : null;
  return (
    <span className={league ? 'size-4 shrink-0' : 'size-5 shrink-0'} aria-hidden="true">
      <Badge name={name} league={league} src={src} />
    </span>
  );
}

function TeamName({ team }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5 text-left">
      <FavoriteBadge name={team.name} id={team.kind === 'team' ? team.sofascore_id : null} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{team.name}</span>
        <span className="block text-xs text-text-muted">{SPORT_LABEL[team.sport] || team.sport}</span>
      </span>
    </span>
  );
}

function TeamSearch({ teams, add, saving }) {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const term = text.trim();
  useEffect(() => {
    const timer = setTimeout(() => setQuery(term), 250);
    return () => clearTimeout(timer);
  }, [term]);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['teamSearch', query],
    queryFn: ({ signal }) => fetchJson(`/api/favorites/search?query=${encodeURIComponent(query)}`, { signal }),
    enabled: Boolean(query) && query === term,
    retry: false,
  });

  return (
    <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md grid-cols-[minmax(0,1fr)] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Legg til favoritt</DialogTitle>
        <DialogDescription>Søk etter et fotballag eller en tennisspiller.</DialogDescription>
      </DialogHeader>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-text-muted" aria-hidden="true" />
        <Input
          type="search"
          aria-label="Søk etter lag eller spiller"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Søk etter navn"
          className="h-10 pl-9"
        />
      </div>
      {term && (
        <div className="max-h-72 overflow-y-auto text-sm text-text-secondary" aria-live="polite">
          {term !== query || isPending ? (
            'Søker…'
          ) : isError ? (
            <Button variant="secondary" onClick={() => refetch()}>
              Søket feilet. Prøv igjen
            </Button>
          ) : !data?.teams?.length ? (
            'Ingen treff'
          ) : (
            data.teams.map((team) => {
              const added = teams.some((item) => favoriteId(item) === favoriteId(team));
              return (
                <button
                  key={favoriteId(team)}
                  type="button"
                  disabled={saving || added}
                  onClick={() => add(team)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-text-primary transition-colors enabled:hover:bg-elevated"
                >
                  <TeamName team={team} />
                  {added ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-primary">
                      <Check className="h-4 w-4" />
                      Følger
                    </span>
                  ) : (
                    <Plus className="h-4 w-4 shrink-0 text-primary" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </DialogContent>
  );
}

function Today() {
  const { data: matches = [], isPending, isError, refetch } = useFavoriteToday();
  if (isError) return <LoadError title="Kunne ikke hente kamper" retry={refetch} />;

  return (
    <Panel className="min-w-0 overflow-hidden">
      <SectionHeader title="Kamper i dag" className="p-5" />
      {isPending && (
        <p className="px-5 pb-5 text-sm text-text-secondary" role="status">
          Henter kamper…
        </p>
      )}
      {!isPending && matches.length === 0 && <EmptyState icon={CalendarDays} title="Ingen kamper i dag" />}
      {Object.entries(SPORT_LABEL).map(([sport, label]) => {
        const rows = matches.filter((match) => match.sport === sport);
        if (!rows.length) return null;
        return (
          <section key={sport}>
            <h3 className="eyebrow border-y border-hairline bg-sunken/60 px-5 py-2">{label}</h3>
            <ul className="divide-y divide-hairline">
              {rows.map((match) => {
                const live = match.status === 'inprogress';
                const time = new Date(match.start);
                return (
                  <li
                    key={match.id}
                    className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 text-sm"
                  >
                    <span className="text-xs text-text-muted figure">
                      {live ? (
                        <span className="text-primary">LIVE</span>
                      ) : Number.isNaN(time.getTime()) ? (
                        '—'
                      ) : (
                        time.toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' })
                      )}
                    </span>
                    <span className="grid min-w-0 gap-1">
                      {['home', 'away'].map((side) => (
                        <span key={side} className="flex min-w-0 items-center gap-2">
                          <FavoriteBadge
                            name={match[side]}
                            id={match.sport === 'football' ? match[`${side}_id`] : null}
                          />
                          <span className="truncate">{match[side]}</span>
                        </span>
                      ))}
                      {match.tournament && (
                        <span className="flex min-w-0 items-center gap-2.5 pl-0.5 text-xs text-text-muted">
                          <FavoriteBadge league id={match.tournament_id} />
                          <span className="truncate">{match.tournament}</span>
                        </span>
                      )}
                    </span>
                    {(match.home_score != null || match.away_score != null) && (
                      <span className="font-medium figure">
                        {match.home_score ?? '–'}–{match.away_score ?? '–'}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </Panel>
  );
}

export default function FavoritesPage() {
  const [searchOpen, setSearchOpen] = useState(false);
  const { data: teams = [], isPending, isError, refetch } = useFavoriteTeams();
  const client = useQueryClient();
  const change = useMutation({
    mutationFn: ({ method, team: { sofascore_id, kind, name, sport, team_id } }) =>
      fetchJson('/api/favorites/teams', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sofascore_id, kind, name, sport, team_id }),
      }),
    onSuccess: async (_, { method, team }) => {
      if (method === 'POST') setSearchOpen(false);
      toast.success(method === 'POST' ? `Følger ${team.name}` : `Fjernet ${team.name}`);
      await Promise.all(
        [queryKeys.favoriteTeams, queryKeys.favoriteToday].map((queryKey) => client.invalidateQueries({ queryKey }))
      );
    },
    onError: () => toast.error('Kunne ikke oppdatere favorittene. Prøv igjen.'),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Favoritter"
        testId="favorites-title"
        action={
          <Button onClick={() => setSearchOpen(true)}>
            <Plus />
            Legg til
          </Button>
        }
      />
      {isPending ? (
        <div className="skeleton h-48" aria-busy="true" />
      ) : isError ? (
        <LoadError title="Kunne ikke laste favorittene" retry={refetch} />
      ) : !teams.length ? (
        <Panel>
          <EmptyState
            icon={Star}
            title="Ingen favoritter ennå"
            description="Følg fotballag og tennisspillere for å se dagens kamper her."
            action={
              <Button variant="secondary" onClick={() => setSearchOpen(true)}>
                <Search />
                Søk etter lag eller spiller
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="grid items-start gap-5 md:grid-cols-[minmax(220px,1fr)_minmax(0,2fr)]">
          <Panel className="min-w-0 p-5">
            <SectionHeader
              title="Følger"
              action={<span className="text-sm text-text-secondary">{teams.length}</span>}
            />
            <ul className="mt-3 divide-y divide-hairline">
              {teams.map((team) => (
                <li key={favoriteId(team)} className="flex items-center justify-between gap-2 py-2">
                  <TeamName team={team} />
                  <button
                    type="button"
                    aria-label={`Fjern ${team.name}`}
                    disabled={change.isPending}
                    onClick={() => change.mutate({ method: 'DELETE', team })}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-text-muted hover:bg-elevated hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
          <Today />
        </div>
      )}
      <details className="group">
        <summary className="panel flex cursor-pointer list-none items-center gap-3 p-5 font-heading font-bold hover:border-border">
          <CalendarDays className="h-5 w-5 text-primary" />
          Arsenals terminliste
          <ChevronDown className="ml-auto h-4 w-4 text-text-muted group-open:rotate-180" />
        </summary>
        <div className="mt-4">
          <FixtureBoard />
        </div>
      </details>
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        {searchOpen && (
          <TeamSearch teams={teams} saving={change.isPending} add={(team) => change.mutate({ method: 'POST', team })} />
        )}
      </Dialog>
    </div>
  );
}
