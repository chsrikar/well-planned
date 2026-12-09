import { useState } from 'react';
import {
  Activity,
  BookOpen,
  Check,
  Coffee,
  Droplets,
  Maximize2,
  Moon,
  PhoneOff,
} from 'lucide-react';
import type { RitualIcon } from '../../store/types';
import { useBurrowStore } from '../../store/useBurrowStore';
import { LittleRitualsModal } from './LittleRitualsModal';

interface LittleRitualsCardProps {
  selectedDate: string;
}

const ICON_MAP: Record<RitualIcon, typeof Activity> = {
  activity: Activity,
  'phone-off': PhoneOff,
  moon: Moon,
  droplets: Droplets,
  book: BookOpen,
  coffee: Coffee,
};

export function LittleRitualsCard({ selectedDate }: LittleRitualsCardProps) {
  const rituals = useBurrowStore((s) => s.rituals);
  const ritualLogs = useBurrowStore((s) => s.ritualLogs);
  const toggleRitualForDate = useBurrowStore((s) => s.toggleRitualForDate);

  const [expanded, setExpanded] = useState(false);

  const checkedIds = ritualLogs[selectedDate] ?? [];
  const doneCount = rituals.filter((r) => checkedIds.includes(r.id)).length;

  return (
    <>
      <section
        aria-label="Little rituals"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          setExpanded(true);
        }}
        className="burrow-card cursor-pointer p-5 transition-colors hover:border-[var(--accent-primary)]/50"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="text-left"
          >
            <h2 className="font-serif text-lg font-medium text-text-primary">
              Little <span className="font-semibold">rituals</span>
            </h2>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs tabular-nums text-text-secondary">
              {doneCount} of {rituals.length}
            </span>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Expand little rituals monthly view"
              title="Open monthly calendar view"
              className="flex h-6 w-6 items-center justify-center rounded-lg border border-border bg-bg text-text-secondary transition-colors hover:text-text-primary"
            >
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
          {rituals.map((ritual) => {
            const checked = checkedIds.includes(ritual.id);
            const Icon = ICON_MAP[ritual.icon] ?? Activity;

            return (
              <button
                key={ritual.id}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggleRitualForDate(selectedDate, ritual.id)}
                className={`flex items-center gap-2 rounded-inner border px-3 py-2 text-left text-xs font-medium transition-colors duration-150 ${
                  checked
                    ? 'border-transparent text-text-primary'
                    : 'border-border bg-bg/60 text-text-secondary hover:text-text-primary'
                }`}
                style={
                  checked
                    ? {
                        backgroundColor: 'var(--accent-primary-soft)',
                        color: 'var(--cat-focus-text)',
                      }
                    : undefined
                }
              >
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: checked
                      ? 'var(--accent-primary-btn)'
                      : 'var(--surface-muted)',
                    color: checked ? '#ffffff' : 'var(--text-secondary)',
                  }}
                >
                  {checked ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </span>
                <span className="truncate">{ritual.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <LittleRitualsModal
        open={expanded}
        initialDate={selectedDate}
        onClose={() => setExpanded(false)}
      />
    </>
  );
}
