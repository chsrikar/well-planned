import { useState, type FormEvent } from 'react';
import { format, parseISO } from 'date-fns';
import { Check, Plus, X } from 'lucide-react';
import { getIsoWeekKey, getWeekDays } from '../../lib/time';
import { useBurrowStore } from '../../store/useBurrowStore';

interface ThisWeekCardProps {
  selectedDate: string;
}

const MAX_INTENTIONS = 4;

export function ThisWeekCard({ selectedDate }: ThisWeekCardProps) {
  const intentions = useBurrowStore((s) => s.intentions);
  const addIntention = useBurrowStore((s) => s.addIntention);
  const toggleIntentionDone = useBurrowStore((s) => s.toggleIntentionDone);
  const deleteIntention = useBurrowStore((s) => s.deleteIntention);

  const [draft, setDraft] = useState('');

  const isoWeek = getIsoWeekKey(selectedDate);
  const weekIntentions = intentions.filter((i) => i.isoWeek === isoWeek);

  const weekDates = getWeekDays(selectedDate);
  const weekRangeLabel = `${format(parseISO(weekDates[0]!), 'MMM d')} – ${format(
    parseISO(weekDates[6]!),
    'MMM d',
  )}`;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || weekIntentions.length >= MAX_INTENTIONS) return;
    addIntention(isoWeek, draft);
    setDraft('');
  };

  return (
    <section aria-label="This week intentions" className="burrow-card p-5 sm:p-6">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="font-serif text-lg font-medium text-text-primary">
          This week
        </h2>
        <span className="text-xs text-text-secondary">{weekRangeLabel}</span>
      </div>

      {weekIntentions.length === 0 ? (
        <p className="mb-3 text-xs leading-relaxed text-text-secondary">
          Set 3 or 4 gentle intentions to anchor your week.
        </p>
      ) : (
        <ul className="mb-3 space-y-2" aria-label="Weekly intentions">
          {weekIntentions.map((item) => (
            <li
              key={item.id}
              className="group flex items-start justify-between gap-2 rounded-inner border border-border/70 bg-bg/50 px-3 py-2"
            >
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={item.done}
                  aria-label={`Mark intention "${item.text}" as ${
                    item.done ? 'not done' : 'done'
                  }`}
                  onClick={() => toggleIntentionDone(item.id)}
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
                <span
                  className={`text-xs leading-relaxed text-text-primary ${
                    item.done ? 'line-through opacity-65' : ''
                  }`}
                >
                  {item.text}
                </span>
              </div>

              <button
                type="button"
                onClick={() => deleteIntention(item.id)}
                aria-label={`Remove intention "${item.text}"`}
                className="rounded p-0.5 text-text-secondary opacity-70 transition-opacity hover:bg-surface-muted hover:text-text-primary hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {weekIntentions.length < MAX_INTENTIONS ? (
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <label htmlFor="week-intention-input" className="sr-only">
            Add an intention for this week
          </label>
          <input
            id="week-intention-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add an intention..."
            className="min-w-0 flex-1 rounded-inner border border-border bg-bg px-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary/60"
          />
          <button
            type="submit"
            aria-label="Add weekly intention"
            disabled={!draft.trim()}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-inner border border-border bg-surface-solid text-text-secondary transition-colors hover:border-[var(--accent-primary)] hover:text-text-primary disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>
      ) : (
        <p className="text-[11px] text-text-secondary">
          4 of 4 intentions set for this week.
        </p>
      )}
    </section>
  );
}
