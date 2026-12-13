import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { previousPeriodRange, toAnalyticsApiSearch } from './filters';
import { fetchJson, queryClient, queryKeys, STALE_LIST_MS, STALE_REFERENCE_MS, STALE_STATS_MS } from './queryClient';

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

export function useUsdRate(currency) {
  return useQuery({
    queryKey: queryKeys.usdRate,
    enabled: currency === 'USD',
    queryFn: () => fetchJson('/api/fx/usd'),
    staleTime: 6 * 60 * 60 * 1000,
    retry: false,
    // Tom kurs er et svar mens bakgrunnsjobben henter. Ikke la den ligge i 6 timer.
    refetchInterval: (query) => {
      if (!query.state.data || query.state.data.nok_per_usd) return false;
      if ((query.state.dataUpdateCount || 0) >= 8) return false;
      return 2500;
    },
  });
}

export function dashboardSearch(now = new Date(), period = '30') {
  return toAnalyticsApiSearch({ period }, now);
}

function dashboardQueryOptions(period = '30') {
  const search = dashboardSearch(new Date(), period);
  const qs = search ? `?${search}` : '';
  return {
    queryKey: queryKeys.dashboard(search),
    queryFn: async ({ signal }) => {
      const payload = await fetchJson(`/api/dashboard${qs}`, { signal });
      return {
        period,
        summary: payload?.summary ?? null,
        recent: asArray(payload?.recent),
        pending: asArray(payload?.pending),
      };
    },
    staleTime: STALE_STATS_MS,
  };
}

export function useDashboard(period) {
  return useQuery({ ...dashboardQueryOptions(period), placeholderData: keepPreviousData });
}

export function prefetchDashboard(period) {
  return queryClient.prefetchQuery(dashboardQueryOptions(period));
}

export function useAnalyticsSummary(search, keepPrevious = true) {
  const qs = search ? `?${search}` : '';
  return useQuery({
    queryKey: queryKeys.analyticsSummary(search),
    queryFn: ({ signal }) => fetchJson(`/api/analytics/summary${qs}`, { signal }),
    staleTime: STALE_STATS_MS,
    placeholderData: keepPrevious ? keepPreviousData : undefined,
  });
}

export function usePreviousDashboardSummary(period) {
  const range = previousPeriodRange(period);
  return useAnalyticsSummary(toAnalyticsApiSearch({ period: 'custom', ...range }), false);
}

export function useBets(search) {
  const params = new URLSearchParams(search || '');
  params.set('include_legs', 'true');
  const qs = params.toString();
  return useQuery({
    queryKey: queryKeys.bets(search),
    queryFn: async ({ signal }) => asArray(await fetchJson(`/api/bets?${qs}`, { signal })),
    staleTime: STALE_LIST_MS,
    placeholderData: keepPreviousData,
  });
}

export function useBet(betId, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.bet(betId),
    queryFn: () => fetchJson(`/api/bets/${encodeURIComponent(betId)}`),
    enabled: Boolean(betId) && enabled,
    staleTime: STALE_LIST_MS,
  });
}

export function useCalendarBets(dateFrom, dateTo, { includeLegs = true, enabled = true } = {}) {
  const search = `date_from=${encodeURIComponent(dateFrom)}&date_to=${encodeURIComponent(dateTo)}`;
  return useQuery({
    queryKey: [...queryKeys.calendarBets(dateFrom, dateTo), includeLegs ? 'legs' : 'flat'],
    queryFn: async ({ signal }) =>
      asArray(await fetchJson(`/api/bets?${search}${includeLegs ? '&include_legs=true' : ''}`, { signal }, 15000)),
    staleTime: STALE_LIST_MS,
    placeholderData: keepPreviousData,
    enabled: enabled && Boolean(dateFrom && dateTo),
  });
}

export function useFavoriteTeams() {
  return useQuery({
    queryKey: queryKeys.favoriteTeams,
    queryFn: async () => asArray(await fetchJson('/api/favorites/teams')),
    staleTime: STALE_REFERENCE_MS,
  });
}

export function useFavoriteToday() {
  return useQuery({
    queryKey: queryKeys.favoriteToday,
    queryFn: async () => asArray(await fetchJson('/api/favorites/today')),
    staleTime: 60_000,
  });
}
