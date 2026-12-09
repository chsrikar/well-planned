import { useState } from 'react';
import { Lightbulb, RefreshCw } from 'lucide-react';
import { PLANNER_TIPS } from '../../lib/copy';
import { getDayIndex } from '../../lib/time';

interface TipCardProps {
  selectedDate: string;
}

export function TipCard({ selectedDate }: TipCardProps) {
  const baseIndex = getDayIndex(selectedDate) % PLANNER_TIPS.length;
  const [offset, setOffset] = useState(0);

  const tip = PLANNER_TIPS[(baseIndex + offset) % PLANNER_TIPS.length]!;

  return (
    <section aria-label="Little planning tip" className="burrow-card p-5 sm:p-6">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-6 w-6 items-center justify-center rounded-full"
            style={{ backgroundColor: 'var(--accent-secondary-soft)' }}
          >
            <Lightbulb
              className="h-3.5 w-3.5"
              style={{ color: 'var(--accent-secondary)' }}
            />
          </span>
          <span className="text-xs font-medium uppercase tracking-wider text-text-secondary">
            Little tip
          </span>
        </div>

        <button
          type="button"
          onClick={() => setOffset((n) => n + 1)}
          aria-label="Show another tip"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <h3 className="text-sm font-medium text-text-primary">{tip.title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-text-secondary">
        {tip.body}
      </p>
    </section>
  );
}
