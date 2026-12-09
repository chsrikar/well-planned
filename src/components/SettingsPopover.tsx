import { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  LogOut,
  RefreshCw,
  Settings as SettingsIcon,
  UploadCloud,
  X,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import { useBurrowStore } from '../store/useBurrowStore';

interface SettingsPopoverProps {
  onOpenAuth: () => void;
}

export function SettingsPopover({ onOpenAuth }: SettingsPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const settings = useBurrowStore((s) => s.settings);
  const user = useBurrowStore((s) => s.user);
  const syncStatus = useBurrowStore((s) => s.syncStatus);
  const syncError = useBurrowStore((s) => s.syncError);
  const updateSettings = useBurrowStore((s) => s.updateSettings);
  const refreshFromCloud = useBurrowStore((s) => s.refreshFromCloud);
  const importLocalToCloud = useBurrowStore((s) => s.importLocalToCloud);
  const signOut = useBurrowStore((s) => s.signOut);

  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open settings"
        aria-expanded={open}
        aria-haspopup="dialog"
        className="flex h-9 w-9 items-center justify-center rounded-inner border border-border bg-surface text-text-secondary transition-colors duration-150 hover:text-text-primary"
      >
        <SettingsIcon className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Burrow settings"
          className="burrow-card absolute right-0 top-11 z-40 w-80 max-w-[calc(100vw-2rem)] bg-surface-solid p-4 shadow-lg"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text-primary">
              Preferences
            </h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close settings"
              className="rounded-lg p-1 text-text-secondary hover:bg-surface-muted hover:text-text-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="settings-name"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Your name
              </label>
              <input
                id="settings-name"
                type="text"
                value={settings.name}
                placeholder="Friend"
                onChange={(e) => updateSettings({ name: e.target.value })}
                className="w-full rounded-inner border border-border bg-bg px-3 py-1.5 text-sm text-text-primary placeholder:text-text-secondary/60"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="settings-day-start"
                  className="mb-1 block text-xs font-medium text-text-secondary"
                >
                  Day starts
                </label>
                <input
                  id="settings-day-start"
                  type="time"
                  value={settings.dayStart}
                  onChange={(e) => {
                    if (e.target.value) {
                      updateSettings({ dayStart: e.target.value });
                    }
                  }}
                  className="w-full rounded-inner border border-border bg-bg px-2.5 py-1.5 text-sm text-text-primary"
                />
              </div>
              <div>
                <label
                  htmlFor="settings-day-end"
                  className="mb-1 block text-xs font-medium text-text-secondary"
                >
                  Day ends
                </label>
                <input
                  id="settings-day-end"
                  type="time"
                  value={settings.dayEnd}
                  onChange={(e) => {
                    if (e.target.value) {
                      updateSettings({ dayEnd: e.target.value });
                    }
                  }}
                  className="w-full rounded-inner border border-border bg-bg px-2.5 py-1.5 text-sm text-text-primary"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-inner border border-border bg-bg/60 px-3 py-2">
              <span className="text-xs font-medium text-text-primary">
                Soft focus chime
              </span>
              <input
                type="checkbox"
                checked={settings.chime}
                onChange={(e) => updateSettings({ chime: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
            </label>

            {/* Cloud Sync (Supabase) */}
            <div className="space-y-2 border-t border-border pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-text-secondary">
                  Supabase cloud sync
                </span>
                {user && (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-medium"
                    style={{
                      color:
                        syncStatus === 'error'
                          ? 'var(--danger)'
                          : 'var(--accent-primary)',
                    }}
                  >
                    {syncStatus === 'error' ? (
                      <CloudOff className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Cloud className="h-3 w-3" aria-hidden="true" />
                    )}
                    {syncStatus === 'syncing'
                      ? 'Syncing'
                      : syncStatus === 'error'
                        ? 'Error'
                        : 'Synced'}
                  </span>
                )}
              </div>

              {user ? (
                <div className="space-y-2 rounded-inner border border-border bg-bg/60 p-2.5">
                  <p className="truncate text-xs font-medium text-text-primary">
                    {user.email}
                  </p>
                  {syncError && (
                    <p className="text-[11px]" style={{ color: 'var(--danger)' }}>
                      {syncError}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => void refreshFromCloud()}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-solid px-2 py-1 text-[11px] font-medium text-text-secondary hover:text-text-primary"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={() => void importLocalToCloud()}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-solid px-2 py-1 text-[11px] font-medium text-text-secondary hover:text-text-primary"
                    >
                      <UploadCloud className="h-3 w-3" aria-hidden="true" />
                      Push local
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void signOut();
                        setOpen(false);
                      }}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                    >
                      <LogOut className="h-3 w-3" aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenAuth();
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-inner border border-border bg-bg px-3 py-1.5 text-xs font-medium text-text-primary transition-colors hover:border-[var(--accent-primary)]"
                >
                  <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                  {supabaseReady
                    ? 'Sign in to sync across devices'
                    : 'Configure Supabase sync'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
