import { parseFilters, toSearch } from './filters.js';

export function presetQuery(filters) {
  const params = new URLSearchParams(toSearch({ ...filters, q: '', date: '', month: '' }));
  if (filters.q?.trim()) params.set('q', filters.q.trim());
  return params.toString();
}

export function presetKey(user) {
  const id = user?.user_id || user?.uid || user?.id;
  if (id) return `bt.betFilters.v1.${id}`;
  if (!user?.email) return null;
  const email = user.email.trim().toLowerCase();
  return `bt.betFilters.v1.legacy.${btoa(encodeURIComponent(email))}`;
}

export function readPresets(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((entry) => typeof entry?.name === 'string' && entry.name.trim() && typeof entry.query === 'string')
      .map(({ name, query }) => ({ name, query: presetQuery(parseFilters(query)) }))
      .filter((entry) => entry.query);
  } catch {
    return [];
  }
}
