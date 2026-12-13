import * as Dialog from '@radix-ui/react-dialog';
import { CalendarDays, LogOut, PanelLeftClose, PanelLeftOpen, Plus, Settings, Star, Tickets, X } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { preloadPage } from '../lib/pageLoaders';
import { cn } from '../lib/utils';
import BrandMark from './BrandMark';
import DisplayControls from './DisplayControls';
import QuickSearch from './QuickSearch';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';

function Pitch(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M12 4v16M2 9h3v6H2m20-6h-3v6h3" />
      <circle cx="12" cy="12" r="3.25" />
    </svg>
  );
}

function ResultCurve(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="m3 14 6-7 5 4 7-7M3 20v-1m6 1v-7m5 7v-4m7 4V10" />
    </svg>
  );
}

const FAVORITES = { page: 'favorites', icon: Star, label: 'Favoritter' };
const SETTINGS = { page: 'settings', icon: Settings, label: 'Innstillinger' };
const PAGES = [
  { page: 'dashboard', icon: Pitch, label: 'Oversikt' },
  { page: 'bets', icon: Tickets, label: 'Spill' },
  { page: 'calendar', icon: CalendarDays, label: 'Kalender' },
  { page: 'analytics', icon: ResultCurve, label: 'Analyse' },
];
const DESKTOP = [...PAGES, FAVORITES];

const breakpoint = '(min-width: 1024px)';
function subscribe(onChange) {
  const media = window.matchMedia?.(breakpoint);
  media?.addEventListener('change', onChange);
  return () => media?.removeEventListener('change', onChange);
}

function isDesktop() {
  return window.matchMedia?.(breakpoint).matches ?? true;
}

function Brand({ collapsed = false }) {
  return (
    <Link
      to="/dashboard"
      aria-label="Bet-Tracker"
      className="brand-lockup inline-flex shrink-0 items-center gap-2 rounded-md"
    >
      <BrandMark className="max-[360px]:h-7 max-[360px]:w-7" />
      {!collapsed && <span className="whitespace-nowrap text-[clamp(1.125rem,6vw,1.55rem)]">Bet-Tracker</span>}
    </Link>
  );
}

function NavItem({ item: { page, icon: Icon, label }, collapsed, mobile, onClick }) {
  return (
    <NavLink
      to={`/${page}`}
      data-testid={`nav-${page}`}
      onClick={onClick}
      title={collapsed ? label : undefined}
      onFocus={() => preloadPage(page)}
      onPointerDown={() => preloadPage(page)}
      className={({ isActive }) =>
        cn(
          'relative flex shrink-0 items-center rounded-lg font-medium transition-colors',
          mobile ? 'h-16 flex-col justify-center gap-1 text-[11px]' : 'h-11 gap-3 px-3 text-sm',
          collapsed && 'justify-center',
          isActive
            ? cn('font-semibold text-primary-strong', page === 'settings' && 'bg-primary/10')
            : 'text-text-secondary hover:bg-elevated/70 hover:text-text-primary'
        )
      }
    >
      <Icon
        className={mobile ? 'h-[21px] w-[21px]' : 'h-[18px] w-[18px] shrink-0'}
        strokeWidth={1.8}
        aria-hidden="true"
      />
      <span className={collapsed ? 'sr-only' : undefined}>{label}</span>
    </NavLink>
  );
}

function Profile({ user }) {
  return (
    <Avatar className="h-8 w-8">
      <AvatarImage src={user?.picture} alt="" />
      <AvatarFallback className="bg-elevated text-xs font-semibold text-text-primary">
        {user?.name?.charAt(0) || 'B'}
      </AvatarFallback>
    </Avatar>
  );
}

function Account({ user, collapsed = false }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className={cn('flex items-center gap-2.5 py-3', collapsed ? 'justify-center' : 'pl-2')}>
      {!collapsed && (
        <>
          <Profile user={user} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium">{user?.name || 'Bruker'}</p>
            <p className="truncate text-xs text-text-muted" title={user?.email}>
              {user?.email}
            </p>
          </div>
        </>
      )}
      <button
        data-testid="logout-btn"
        type="button"
        onClick={async () => {
          await logout();
          navigate('/login', { replace: true });
        }}
        aria-label="Logg ut"
        title="Logg ut"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-text-secondary transition-colors hover:bg-elevated hover:text-text-primary"
      >
        <LogOut className="h-[18px] w-[18px]" />
      </button>
    </div>
  );
}

function DesktopMenu({ user, collapsed, onToggle, commands }) {
  const { pathname } = useLocation();
  const current = DESKTOP.findIndex(({ page }) => pathname === `/${page}`);
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const toggleLabel = collapsed ? 'Vis sidemeny' : 'Skjul sidemeny';

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-[var(--sidebar-width)] flex-col overflow-y-auto overflow-x-hidden border-r border-hairline bg-sunken transition-[width] duration-200 ease-out">
      <div className={cn('flex items-center py-6', collapsed ? 'justify-center' : 'pl-5')}>
        <Brand collapsed={collapsed} />
      </div>
      <div className="flex justify-center px-3 pb-3">
        <QuickSearch compact={collapsed} actions={commands} />
      </div>
      <nav id="desktop-nav" className="relative flex flex-1 flex-col gap-1 px-3 pt-2" aria-label="Sider">
        <span
          aria-hidden="true"
          className="nav-track"
          style={{ transform: `translateY(${Math.max(current, 0) * 3}rem)`, opacity: current < 0 ? 0 : 1 }}
        />
        {DESKTOP.map((item) => (
          <NavItem key={item.page} item={item} collapsed={collapsed} />
        ))}
      </nav>
      <div className="space-y-1 px-3 pb-1 pt-6">
        <div className={cn('flex items-center justify-between', collapsed ? 'flex-col' : 'pl-3 pr-0.5')}>
          {!collapsed && <span className="text-sm font-medium text-text-secondary">Visning</span>}
          <DisplayControls className={collapsed ? 'flex-col' : undefined} />
        </div>
        <NavItem item={SETTINGS} collapsed={collapsed} />
        <button
          type="button"
          aria-controls="desktop-nav"
          aria-expanded={!collapsed}
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={onToggle}
          className={cn(
            'flex h-11 w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 text-sm font-medium text-text-secondary hover:bg-elevated/70 hover:text-text-primary',
            collapsed && 'justify-center'
          )}
        >
          <ToggleIcon className="h-[18px] w-[18px] shrink-0" />
          {!collapsed && toggleLabel}
        </button>
        <div className="border-t border-hairline">
          <Account user={user} collapsed={collapsed} />
        </div>
      </div>
    </aside>
  );
}

function MobileMenu({ user, commands, newBet }) {
  const tabs = [...PAGES.slice(0, 2), newBet, ...PAGES.slice(2)];
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const current = tabs.findIndex(({ page }) => pathname === `/${page}`);
  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-hairline bg-sunken px-3 sm:px-6">
        <Brand />
        <div className="-mr-1 flex items-center">
          <QuickSearch compact actions={commands} />
          <DisplayControls />
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger
              className={cn(
                'ml-1 grid h-10 w-10 place-items-center rounded-full hover:bg-elevated',
                current < 0 && 'ring-1 ring-primary'
              )}
              aria-label="Åpne meny"
            >
              <Profile user={user} />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-black/55 data-[state=open]:animate-in data-[state=open]:fade-in" />
              <Dialog.Content
                aria-describedby={undefined}
                className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[90dvh] max-w-lg overflow-y-auto rounded-t-2xl border border-hairline bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-popover duration-200 data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom"
              >
                <div className="flex items-center justify-between pl-2">
                  <Dialog.Title className="text-base font-bold">Min konto</Dialog.Title>
                  <Dialog.Close
                    className="grid h-10 w-10 place-items-center rounded-lg hover:bg-elevated"
                    aria-label="Lukk meny"
                  >
                    <X className="h-5 w-5" />
                  </Dialog.Close>
                </div>
                <Account user={user} />
                <nav aria-label="Flere sider" className="border-t border-hairline pt-2">
                  <NavItem item={FAVORITES} onClick={() => setOpen(false)} />
                  <NavItem item={SETTINGS} onClick={() => setOpen(false)} />
                </nav>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </header>

      <nav
        aria-label="Sider"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-sunken pb-[env(safe-area-inset-bottom)]"
      >
        <div className="relative mx-auto grid max-w-xl grid-cols-5 items-center">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 flex w-1/5 justify-center transition-[transform,opacity] duration-300 ease-out"
            style={{ transform: `translateX(${Math.max(current, 0) * 100}%)`, opacity: current < 0 ? 0 : 1 }}
          >
            <span className="h-[3px] w-9 rounded-b-full bg-primary" />
          </span>
          {tabs.map((item) =>
            item === newBet ? (
              <Link
                key={item.page}
                to={item.to}
                aria-label={item.label}
                data-testid="nav-new-bet"
                onPointerDown={() => preloadPage('bets')}
                className="grid h-11 w-12 place-items-center justify-self-center rounded-xl bg-primary text-primary-foreground transition-transform active:scale-95"
              >
                <Plus className="h-6 w-6" strokeWidth={2.5} />
              </Link>
            ) : (
              <NavItem key={item.page} item={item} mobile />
            )
          )}
        </div>
      </nav>
    </>
  );
}

export default function Sidebar(props) {
  const desktop = useSyncExternalStore(subscribe, isDesktop);
  const { pathname, search } = useLocation();
  const params = new URLSearchParams(pathname === '/bets' ? search : '');
  params.set('new', '1');
  const newBet = { page: 'new', icon: Plus, label: 'Nytt spill', to: `/bets?${params}` };
  const commands = [...DESKTOP, SETTINGS, newBet];
  return desktop ? (
    <DesktopMenu {...props} commands={commands} />
  ) : (
    <MobileMenu user={props.user} commands={commands} newBet={newBet} />
  );
}
