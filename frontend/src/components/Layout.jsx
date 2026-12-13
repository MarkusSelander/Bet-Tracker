import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { dashboardPeriod } from '../lib/filters';
import { setMoneyRates } from '../lib/format';
import { prefetchDashboard, useUsdRate } from '../lib/queries';
import PageFallback from './PageFallback';
import Sidebar from './Sidebar';

const SIDEBAR_KEY = 'bt.sidebarCollapsed';

function readSidebar() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function Layout() {
  const { user } = useAuth();
  const { pathname, search, hash } = useLocation();
  const navigation = useNavigationType();
  const [collapsed, setCollapsed] = useState(readSidebar);
  function toggleSidebar() {
    setCollapsed(!collapsed);
    try {
      localStorage.setItem(SIDEBAR_KEY, String(!collapsed));
    } catch {
      // Browser storage can be disabled. The menu still works for this session.
    }
  }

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
    <div className="min-h-screen" style={{ '--sidebar-width': collapsed ? '4.5rem' : '14rem' }}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-md focus:bg-elevated focus:px-3 focus:py-2 focus:text-sm"
      >
        Hopp til innhold
      </a>

      <Sidebar user={user} collapsed={collapsed} onToggle={toggleSidebar} />

      <main id="main" className="lg:pl-[var(--sidebar-width)] lg:transition-[padding-left] lg:duration-200 lg:ease-out">
        <div className="mx-auto w-full max-w-[1360px] px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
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
