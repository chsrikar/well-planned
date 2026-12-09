import { useEffect, useRef, useState } from 'react';
import { Settings as SettingsIcon, Trash2, X } from 'lucide-react';
import { hasAnySampleData, useBurrowStore } from '../store/useBurrowStore';

export function SettingsPopover() {
  const [open, setOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const settings = useBurrowStore((s) => s.settings);
  const blocks = useBurrowStore((s) => s.blocks);
  const tasks = useBurrowStore((s) => s.tasks);
  const intentions = useBurrowStore((s) => s.intentions);
  const priorities = useBurrowStore((s) => s.priorities);
  const notes = useBurrowStore((s) => s.notes);
  const updateSettings = useBurrowStore((s) => s.updateSettings);
  const clearSampleData = useBurrowStore((s) => s.clearSampleData);

  const samplePresent = hasAnySampleData({
    blocks,
    tasks,
    intentions,
    priorities,
    notes,
  });

  useEffect(() => {
    if (!open) {
      setConfirmClear(false);
      return;
    }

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

            <div className="border-t border-border pt-3">
              {samplePresent ? (
                confirmClear ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-text-secondary">
                      Remove sample items?
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="rounded-lg px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-surface-muted"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          clearSampleData();
                          setConfirmClear(false);
                        }}
                        className="rounded-lg px-2.5 py-1 text-xs font-medium text-white"
                        style={{ backgroundColor: 'var(--danger)' }}
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-inner border border-border px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear sample data
                  </button>
                )
              ) : (
                <p className="text-center text-xs text-text-secondary">
                  Sample data cleared. Stored locally in this browser.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
