import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { buildPlannedBlocksForDay } from '../../lib/planner';
import {
  doneMinutes,
  formatHoursStat,
  freeMinutes,
  getNowMinutes,
  getTodayDateStr,
  plannedMinutes,
} from '../../lib/time';
import type { Block } from '../../store/types';
import { useBurrowStore } from '../../store/useBurrowStore';

interface DailyCheckStripProps {
  now: Date;
  selectedDate: string;
  dayBlocks: Block[];
  dayStart: string;
  dayEnd: string;
}

export function DailyCheckStrip({
  now,
  selectedDate,
  dayBlocks,
  dayStart,
  dayEnd,
}: DailyCheckStripProps) {
  const tasks = useBurrowStore((s) => s.tasks);
  const addBlocksBatch = useBurrowStore((s) => s.addBlocksBatch);
  const [notice, setNotice] = useState<string | null>(null);

  const planned = plannedMinutes(dayBlocks);
  const free = freeMinutes(dayBlocks, dayStart, dayEnd);
  const done = doneMinutes(dayBlocks);

  const handlePlanMyDay = () => {
    const isToday = selectedDate === getTodayDateStr(now);
    const minStart = isToday ? getNowMinutes(now) : 0;
    const additions = buildPlannedBlocksForDay(
      tasks,
      dayBlocks,
      selectedDate,
      dayStart,
      dayEnd,
      minStart,
      4,
    );
    if (additions.length === 0) {
      setNotice('No open tasks fit remaining gaps.');
    } else {
      addBlocksBatch(additions);
      setNotice(
        `Added ${additions.length} ${
          additions.length === 1 ? 'block' : 'blocks'
        } into open gaps.`,
      );
    }
    window.setTimeout(() => setNotice(null), 3500);
  };

  const stats = [
    {
      label: 'planned',
      value: formatHoursStat(planned),
      accent: 'var(--accent-secondary)',
      bg: 'var(--accent-secondary-soft)',
    },
    {
      label: `free · ${dayEnd}`,
      value: formatHoursStat(free),
      accent: 'var(--accent-primary)',
      bg: 'var(--accent-primary-soft)',
    },
    {
      label: 'done',
      value: formatHoursStat(done),
      accent: 'var(--highlight)',
      bg: 'var(--highlight-soft)',
    },
  ];

  return (
    <section aria-label="Daily check" className="burrow-card p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-serif text-lg font-medium text-text-primary">
          Daily <span className="font-semibold">check</span>
        </h2>

        <button
          type="button"
          onClick={handlePlanMyDay}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg px-3 py-1 text-xs font-medium text-text-primary transition-colors hover:border-[var(--accent-primary)] hover:bg-surface-muted"
        >
          <Sparkles
            className="h-3.5 w-3.5"
            style={{ color: 'var(--highlight)' }}
            aria-hidden="true"
          />
          Plan my day
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="min-w-0 rounded-inner border border-border/70 px-2.5 py-2 sm:px-3 sm:py-2.5"
            style={{ backgroundColor: stat.bg }}
          >
            <div
              className="mb-1.5 h-1 w-full rounded-full"
              style={{ backgroundColor: stat.accent }}
            />
            <p className="font-serif text-lg font-medium tabular-nums text-text-primary sm:text-xl">
              {stat.value}
            </p>
            <p className="truncate text-[11px] text-text-secondary">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {notice && (
        <p role="status" className="mt-2.5 text-xs text-text-secondary">
          {notice}
        </p>
      )}
    </section>
  );
}
