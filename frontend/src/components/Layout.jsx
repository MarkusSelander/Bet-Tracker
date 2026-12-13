import { Suspense, useEffect } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { dashboardPeriod } from '../lib/filters';
import { setMoneyRates } from '../lib/format';
import { prefetchDashboard, useUsdRate } from '../lib/queries';
import PageFallback from './PageFallback';
import Sidebar from './Sidebar';

export default function Layout() {
  const { user } = useAuth();
  const { pathname, search, hash } = useLocation();
  const navigation = useNavigationType();
  const { data: fx } = useUsdRate(user?.currency);
  // Start the report while the lazy dashboard bundle is loading.
  useEffect(() => {
    if (pathname === '/' || pathname === '/dashboard') prefetchDashboard(dashboardPeriod(search));
  }, [pathname, search]);
  setMoneyRates({
    unitSize: user?.unit_size ?? null,
    nokPerUsd: fx?.nok_per_usd ?? null,
  });

  useEffect(() => {
    if (!hash && navigation === 'PUSH') window.scrollTo(0, 0);
  }, [pathname, navigation, hash]);

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-md focus:bg-elevated focus:px-3 focus:py-2 focus:text-sm"
      >
        Hopp til innhold
      </a>

      <Sidebar user={user} />

      <main id="main" className="lg:pl-56">
        <div className="mx-auto w-full max-w-[1360px] px-4 pb-12 pt-5 sm:px-6 lg:px-10 lg:pt-8">
          <Suspense fallback={<PageFallback />}>
            <div key={pathname} className="animate-enter">
              <Outlet context={{ user }} />
            </div>
          </Suspense>
        </div>
      </main>
    </div>
  );
}
