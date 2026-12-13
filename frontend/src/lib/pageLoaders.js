// Share import paths between route rendering, session restore and navigation.
export const pageLoaders = {
  dashboard: () => import('../pages/Dashboard'),
  bets: () => import('../pages/BetsPage'),
  calendar: () => import('../pages/CalendarPage'),
  analytics: () => import('../pages/AnalyticsPage'),
  favorites: () => import('../pages/FavoritesPage'),
  settings: () => import('../pages/SettingsPage'),
};

export function preloadPage(page) {
  if (!Object.hasOwn(pageLoaders, page)) return;
  // A failed speculative load can be retried on navigation.
  pageLoaders[page]().catch(() => {});
}

export function preloadDashboard() {
  preloadPage('dashboard');
}
