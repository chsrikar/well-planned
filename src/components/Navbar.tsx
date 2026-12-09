import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Cloud,
  CloudOff,
  Moon,
  NotebookPen,
  Search,
  Sun,
  Sunrise,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import { useBurrowStore } from '../store/useBurrowStore';
import type { ActiveTab } from '../store/types';
import { SettingsPopover } from './SettingsPopover';

const NAV_ITEMS: readonly {
  id: ActiveTab;
  label: string;
  icon: typeof Sunrise;
}[] = [
  { id: 'today', label: 'Today', icon: Sunrise },
  { id: 'week', label: 'Week', icon: CalendarDays },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'notes', label: 'Notes', icon: NotebookPen },
];

interface NavbarProps {
  isDark: boolean;
  onOpenSearch: () => void;
  onOpenAuth: () => void;
}

export function Navbar({ isDark, onOpenSearch, onOpenAuth }: NavbarProps) {
  const activeTab = useBurrowStore((s) => s.activeTab);
  const setActiveTab = useBurrowStore((s) => s.setActiveTab);
  const setTheme = useBurrowStore((s) => s.setTheme);
  const tasks = useBurrowStore((s) => s.tasks);
  const settings = useBurrowStore((s) => s.settings);
  const user = useBurrowStore((s) => s.user);
  const syncStatus = useBurrowStore((s) => s.syncStatus);

  const openTaskCount = tasks.filter((t) => !t.done).length;
  const displayName = settings.name.trim();
  const supabaseConfigured = isSupabaseConfigured();

  const toggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="flex items-center gap-2.5 rounded-inner px-1 py-0.5 text-left"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-full"
              style={{ backgroundColor: 'var(--accent-primary-soft)' }}
            >
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              />
            </span>
            <span className="font-serif text-lg font-medium tracking-tight text-text-primary">
              Burrow
            </span>
          </button>

          {/* Desktop / Tablet Top Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2 rounded-inner px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 ${
                    active
                      ? 'text-text-primary'
                      : 'text-text-secondary hover:bg-surface-muted hover:text-text-primary'
                  }`}
                  style={
                    active
                      ? { backgroundColor: 'var(--accent-primary-soft)' }
                      : undefined
                  }
                >
                  <Icon
                    className="h-4 w-4"
                    style={
                      active ? { color: 'var(--accent-primary)' } : undefined
                    }
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                  {id === 'tasks' && openTaskCount > 0 && (
                    <span
                      className="rounded-full px-1.5 py-0.2 text-[11px] font-semibold tabular-nums"
                      style={{
                        backgroundColor: 'var(--accent-primary-soft)',
                        color: 'var(--cat-focus-text)',
                      }}
                    >
                      {openTaskCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search Burrow (Ctrl+K)"
            className="flex h-9 items-center gap-2 rounded-inner border border-border bg-surface px-2.5 text-xs text-text-secondary transition-colors duration-150 hover:text-text-primary sm:px-3"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium sm:inline">
              Ctrl K
            </kbd>
          </button>

          {user ? (
            <button
              type="button"
              onClick={onOpenAuth}
              title={`Signed in as ${user.email} (${syncStatus})`}
              aria-label={`Account ${user.email}`}
              className="hidden h-9 items-center gap-1.5 rounded-inner border border-border bg-surface px-2.5 text-xs font-medium text-text-primary transition-colors hover:border-[var(--accent-primary)] sm:inline-flex"
            >
              {syncStatus === 'error' ? (
                <CloudOff
                  className="h-3.5 w-3.5"
                  style={{ color: 'var(--danger)' }}
                  aria-hidden="true"
                />
              ) : (
                <Cloud
                  className="h-3.5 w-3.5"
                  style={{ color: 'var(--accent-primary)' }}
                  aria-hidden="true"
                />
              )}
              <span className="max-w-[100px] truncate">
                {displayName || user.email.split('@')[0]}
              </span>
            </button>
          ) : (
            supabaseConfigured && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="hidden h-9 items-center gap-1.5 rounded-inner border border-border bg-surface px-2.5 text-xs font-medium text-text-secondary transition-colors hover:border-[var(--accent-primary)] hover:text-text-primary sm:inline-flex"
              >
                <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign in</span>
              </button>
            )
          )}

          {!user && displayName && (
            <div className="hidden items-center gap-2 rounded-inner px-2 py-1 lg:flex">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--accent-primary-soft)',
                  color: 'var(--cat-focus-text)',
                }}
              >
                {displayName.charAt(0).toUpperCase()}
              </span>
              <span className="text-xs font-medium text-text-primary">
                {displayName}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-9 w-9 items-center justify-center rounded-inner border border-border bg-surface text-text-secondary transition-colors duration-150 hover:text-text-primary"
          >
            {isDark ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <SettingsPopover onOpenAuth={onOpenAuth} />
        </div>
      </div>
    </header>
  );
}
