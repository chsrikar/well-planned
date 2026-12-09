import { Heart } from 'lucide-react';
import { CATEGORY_META } from '../../lib/copy';
import type { Block } from '../../store/types';
import { useBurrowStore } from '../../store/useBurrowStore';

interface LookingForwardCardProps {
  dayBlocks: Block[];
}

export function LookingForwardCard({ dayBlocks }: LookingForwardCardProps) {
  const toggleBlockLookingForward = useBurrowStore(
    (s) => s.toggleBlockLookingForward,
  );
  const favorites = dayBlocks.filter((b) => b.lookingForward);

  return (
    <section
      aria-label="Looking forward to"
      className="burrow-card p-4 sm:p-5"
      style={{ backgroundColor: 'var(--cat-health-bg)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-text-primary">
          Looking <strong className="font-semibold">forward to</strong>
        </h2>
        <Heart
          className="h-3.5 w-3.5"
          style={{ color: 'var(--cat-health)' }}
          fill={favorites.length > 0 ? 'var(--cat-health)' : 'none'}
          aria-hidden="true"
        />
      </div>

      {favorites.length === 0 ? (
        <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
          Mark a block with ♥ that you&apos;re looking forward to today.
        </p>
      ) : (
        <ul className="mt-2.5 space-y-1.5">
          {favorites.map((b) => {
            const meta = CATEGORY_META[b.category];
            return (
              <li
                key={b.id}
                className="flex items-center justify-between gap-2 rounded-inner bg-surface-solid/80 px-3 py-1.5 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: meta.dotVar }}
                  />
                  <span className="truncate font-medium text-text-primary">
                    {b.title}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => toggleBlockLookingForward(b.id)}
                  aria-label={`Remove ${b.title} from looking forward to`}
                  className="shrink-0 text-[11px] tabular-nums text-text-secondary hover:text-text-primary"
                >
                  {b.start}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
