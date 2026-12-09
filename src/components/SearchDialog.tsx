import { useEffect, useRef, useState } from 'react';
import { format, parseISO } from 'date-fns';
import {
  Calendar,
  CheckSquare,
  NotebookPen,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CATEGORY_META } from '../lib/copy';
import { useBurrowStore } from '../store/useBurrowStore';

interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SearchDialog({ open, onClose }: SearchDialogProps) {
  const blocks = useBurrowStore((s) => s.blocks);
  const tasks = useBurrowStore((s) => s.tasks);
  const intentions = useBurrowStore((s) => s.intentions);
  const notes = useBurrowStore((s) => s.notes);
  const setSelectedDate = useBurrowStore((s) => s.setSelectedDate);
  const setActiveTab = useBurrowStore((s) => s.setActiveTab);

  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();

  const matchingBlocks = blocks
    .filter(
      (b) =>
        !q ||
        b.title.toLowerCase().includes(q) ||
        (b.note && b.note.toLowerCase().includes(q)) ||
        b.category.toLowerCase().includes(q),
    )
    .slice(0, 6);

  const matchingTasks = tasks
    .filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.category && t.category.toLowerCase().includes(q)),
    )
    .slice(0, 6);

  const matchingIntentions = intentions
    .filter((i) => !q || i.text.toLowerCase().includes(q))
    .slice(0, 4);

  const matchingNotes = notes
    .filter(
      (n) =>
        !q ||
        n.body.toLowerCase().includes(q) ||
        (n.title && n.title.toLowerCase().includes(q)),
    )
    .slice(0, 4);

  const hasResults =
    matchingBlocks.length > 0 ||
    matchingTasks.length > 0 ||
    matchingIntentions.length > 0 ||
    matchingNotes.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/35 p-4 pt-16 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search Burrow"
        className="w-full max-w-lg overflow-hidden rounded-[20px] border border-border bg-surface-solid shadow-xl"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-text-secondary" aria-hidden="true" />
          <label htmlFor="burrow-search-input" className="sr-only">
            Search blocks, tasks, and intentions
          </label>
          <input
            ref={inputRef}
            id="burrow-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search blocks, tasks, or weekly intentions..."
            className="min-w-0 flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-secondary/65 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-lg p-1 text-text-secondary hover:bg-surface-muted hover:text-text-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {!hasResults && (
            <p className="py-6 text-center text-sm text-text-secondary">
              No matches for &ldquo;{query}&rdquo;.
            </p>
          )}

          {matchingBlocks.length > 0 && (
            <div>
              <p className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-wider text-text-secondary">
                Blocks
              </p>
              <ul className="space-y-1">
                {matchingBlocks.map((b) => {
                  const meta = CATEGORY_META[b.category];
                  return (
                    <li key={b.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDate(b.date);
                          setActiveTab('today');
                          onClose();
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-inner px-3 py-2 text-left text-sm transition-colors hover:bg-surface-muted"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Calendar
                            className="h-3.5 w-3.5 shrink-0 text-text-secondary"
                            aria-hidden="true"
                          />
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: meta.dotVar }}
                          />
                          <span className="truncate font-medium text-text-primary">
                            {b.title}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-text-secondary">
                          {format(parseISO(b.date), 'MMM d')} · {b.start}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {matchingTasks.length > 0 && (
            <div>
              <p className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-wider text-text-secondary">
                Tasks
              </p>
              <ul className="space-y-1">
                {matchingTasks.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('tasks');
                        onClose();
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-inner px-3 py-2 text-left text-sm transition-colors hover:bg-surface-muted"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <CheckSquare
                          className="h-3.5 w-3.5 shrink-0 text-text-secondary"
                          aria-hidden="true"
                        />
                        <span
                          className={`truncate font-medium text-text-primary ${
                            t.done ? 'line-through opacity-60' : ''
                          }`}
                        >
                          {t.title}
                        </span>
                      </span>
                      {t.durationMinutes && (
                        <span className="shrink-0 text-xs text-text-secondary">
                          {t.durationMinutes}m
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {matchingIntentions.length > 0 && (
            <div>
              <p className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-wider text-text-secondary">
                Week intentions
              </p>
              <ul className="space-y-1">
                {matchingIntentions.map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('today');
                        onClose();
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-inner px-3 py-2 text-left text-sm transition-colors hover:bg-surface-muted"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Sparkles
                          className="h-3.5 w-3.5 shrink-0 text-text-secondary"
                          aria-hidden="true"
                        />
                        <span className="truncate text-text-primary">{i.text}</span>
                      </span>
                      <span className="shrink-0 text-xs text-text-secondary">
                        {i.isoWeek}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {matchingNotes.length > 0 && (
            <div>
              <p className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-wider text-text-secondary">
                Notes
              </p>
              <ul className="space-y-1">
                {matchingNotes.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('notes');
                        onClose();
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-inner px-3 py-2 text-left text-sm transition-colors hover:bg-surface-muted"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <NotebookPen
                          className="h-3.5 w-3.5 shrink-0 text-text-secondary"
                          aria-hidden="true"
                        />
                        <span className="truncate text-text-primary">
                          {n.title || n.body}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
