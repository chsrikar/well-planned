import { useState, type FormEvent } from 'react';
import { CalendarPlus, Check, Plus, X } from 'lucide-react';
import { CATEGORY_META } from '../../lib/copy';
import type { Block } from '../../store/types';
import { useBurrowStore } from '../../store/useBurrowStore';

interface YourThreeCardProps {
  selectedDate: string;
  dayBlocks: Block[];
  onSchedulePriority: (title: string, priorityId: string) => void;
}

export function YourThreeCard({
  selectedDate,
  dayBlocks,
  onSchedulePriority,
}: YourThreeCardProps) {
  const priorities = useBurrowStore((s) => s.priorities);
  const addPriority = useBurrowStore((s) => s.addPriority);
  const togglePriorityDone = useBurrowStore((s) => s.togglePriorityDone);
  const deletePriority = useBurrowStore((s) => s.deletePriority);

  const [draft, setDraft] = useState('');

  const todayPriorities = priorities.filter((p) => p.date === selectedDate);
  const doneCount = todayPriorities.filter((p) => p.done).length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || todayPriorities.length >= 3) return;
    addPriority(selectedDate, draft);
    setDraft('');
  };

  return (
    <section aria-label="Your three priorities" className="burrow-card p-5">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="font-serif text-lg font-medium text-text-primary">
          Your <span className="font-semibold">three</span>
        </h2>
        <span className="text-xs tabular-nums text-text-secondary">
          {doneCount} of {Math.max(3, todayPriorities.length)}
        </span>
      </div>

      {todayPriorities.length === 0 ? (
        <p className="mb-3 text-xs leading-relaxed text-text-secondary">
          Pick up to three things that would make today feel complete.
        </p>
      ) : (
        <ul className="mb-3 space-y-2" aria-label="Top three priorities">
          {todayPriorities.map((item) => {
            const linkedBlock = item.linkedBlockId
              ? dayBlocks.find((b) => b.id === item.linkedBlockId)
              : dayBlocks.find(
                  (b) =>
                    b.title.trim().toLowerCase() ===
                    item.title.trim().toLowerCase(),
                );
            const meta = item.category ? CATEGORY_META[item.category] : null;

            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2.5 rounded-inner border border-border/80 px-3 py-2.5"
                style={{
                  backgroundColor: meta ? meta.bgVar : 'var(--surface-muted)',
                }}
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.done}
                    aria-label={`Mark "${item.title}" complete`}
                    onClick={() => togglePriorityDone(item.id)}
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                      item.done
                        ? 'border-transparent text-white'
                        : 'border-border bg-surface-solid hover:border-[var(--accent-primary)]'
                    }`}
                    style={
                      item.done
                        ? { backgroundColor: 'var(--accent-primary-btn)' }
                        : undefined
                    }
                  >
                    {item.done && <Check className="h-3 w-3" aria-hidden="true" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-xs font-medium text-text-primary ${
                        item.done ? 'line-through opacity-65' : ''
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-[11px] text-text-secondary">
                      {linkedBlock
                        ? `scheduled ${linkedBlock.start}`
                        : `not scheduled yet${
                            item.durationMinutes ? ` · ${item.durationMinutes} min` : ''
                          }`}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {!linkedBlock && !item.done && (
                    <button
                      type="button"
                      onClick={() => onSchedulePriority(item.title, item.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-solid px-2 py-1 text-[11px] font-medium text-text-primary transition-colors hover:border-[var(--accent-primary)]"
                    >
                      <CalendarPlus className="h-3 w-3" aria-hidden="true" />
                      Schedule
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deletePriority(item.id)}
                    aria-label={`Remove "${item.title}"`}
                    className="rounded p-1 text-text-secondary hover:bg-surface-solid/70 hover:text-text-primary"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {todayPriorities.length < 3 && (
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <label htmlFor="your-three-input" className="sr-only">
            Add one of your top three priorities
          </label>
          <input
            id="your-three-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add a key priority..."
            className="min-w-0 flex-1 rounded-inner border border-border bg-bg px-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary/60"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Add priority"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-inner border border-border bg-surface-solid text-text-secondary hover:border-[var(--accent-primary)] hover:text-text-primary disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>
      )}
    </section>
  );
}
