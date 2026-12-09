import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Heart,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { CATEGORY_META } from '../../lib/copy';
import {
  blockToInterval,
  buildTimelineEntries,
  currentBlock,
  formatDuration,
  getNowMinutes,
  getTodayDateStr,
} from '../../lib/time';
import type { Block } from '../../store/types';
import { useBurrowStore } from '../../store/useBurrowStore';

interface TimelineCardProps {
  now: Date;
  selectedDate: string;
  dayBlocks: Block[];
  dayStart: string;
  dayEnd: string;
  onOpenAdd: (prefill?: { start?: string; end?: string }) => void;
  onOpenEdit: (block: Block) => void;
}

export function TimelineCard({
  now,
  selectedDate,
  dayBlocks,
  dayStart,
  dayEnd,
  onOpenAdd,
  onOpenEdit,
}: TimelineCardProps) {
  const toggleBlockDone = useBurrowStore((s) => s.toggleBlockDone);
  const toggleBlockLookingForward = useBurrowStore(
    (s) => s.toggleBlockLookingForward,
  );
  const deleteBlock = useBurrowStore((s) => s.deleteBlock);
  const startFocus = useBurrowStore((s) => s.startFocus);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenuId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [openMenuId]);

  const todayStr = getTodayDateStr(now);
  const isToday = selectedDate === todayStr;
  const nowMins = getNowMinutes(now);
  const activeBlock = isToday ? currentBlock(dayBlocks, nowMins) : null;
  const entries = buildTimelineEntries(dayBlocks, dayStart, dayEnd);

  return (
    <section aria-label="Your day timeline" className="burrow-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl font-medium text-text-primary">
            Your <span className="font-semibold">day</span>
          </h2>
          <p className="text-xs text-text-secondary">
            {dayBlocks.length} {dayBlocks.length === 1 ? 'block' : 'blocks'} · Tap a free gap to schedule
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenAdd()}
          className="burrow-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add block
          <kbd className="ml-0.5 hidden rounded bg-white/20 px-1 py-0.5 text-[10px] font-normal sm:inline">
            N
          </kbd>
        </button>
      </div>

      {dayBlocks.length === 0 && (
        <p className="mb-3 rounded-inner bg-surface-muted/60 px-4 py-3 text-sm text-text-secondary">
          Nothing planned yet — your day is wide open.
        </p>
      )}

      <ol className="space-y-2" aria-label="Schedule timeline">
        {entries.map((entry) => {
          if (entry.type === 'gap') {
            const { gap } = entry;
            return (
              <li key={`gap-${gap.start}-${gap.end}`}>
                <button
                  type="button"
                  onClick={() => onOpenAdd({ start: gap.start, end: gap.end })}
                  className="group flex w-full items-center justify-between rounded-inner border border-dashed border-border/80 px-3 py-1.5 text-left text-xs text-text-secondary transition-colors duration-150 hover:border-[var(--accent-primary)] hover:bg-surface-muted/50 hover:text-text-primary"
                >
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums opacity-75">
                      {gap.start}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Free · {formatDuration(gap.durationMinutes)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Add
                  </span>
                </button>
              </li>
            );
          }

          const { block, endMinutes } = entry;
          const isCurrent = activeBlock?.id === block.id;
          const isPast = isToday && endMinutes <= nowMins && !isCurrent;
          const meta = CATEGORY_META[block.category];
          const menuOpen = openMenuId === block.id;

          return (
            <li
              key={block.id}
              className={`relative flex items-start justify-between gap-2.5 rounded-inner border px-3 py-2.5 transition-colors duration-150 ${
                isCurrent
                  ? 'border-[var(--highlight)]'
                  : 'border-border bg-surface-solid/65'
              } ${isPast ? 'opacity-65' : ''}`}
              style={
                isCurrent
                  ? { backgroundColor: 'var(--highlight-soft)' }
                  : undefined
              }
            >
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={block.done}
                  aria-label={`Mark "${block.title}" as ${
                    block.done ? 'not done' : 'done'
                  }`}
                  onClick={() => toggleBlockDone(block.id)}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-150 ${
                    block.done
                      ? 'border-transparent text-white'
                      : 'border-border bg-bg hover:border-[var(--accent-primary)]'
                  }`}
                  style={
                    block.done
                      ? { backgroundColor: 'var(--accent-primary-btn)' }
                      : undefined
                  }
                >
                  {block.done && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: meta.dotVar }}
                      title={meta.label}
                    />
                    <span className="text-[11px] font-medium tabular-nums text-text-secondary">
                      {block.start} – {block.end}
                    </span>
                    {block.actualMinutes ? (
                      <span className="text-[11px] text-text-secondary">
                        · {block.actualMinutes}m focused
                      </span>
                    ) : null}
                    {isCurrent && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                        style={{
                          backgroundColor: 'var(--highlight)',
                          color: '#2B2A28',
                        }}
                      >
                        now
                      </span>
                    )}
                  </div>

                  <p
                    className={`mt-0.5 text-sm font-medium text-text-primary ${
                      block.done ? 'line-through opacity-70' : ''
                    }`}
                  >
                    {block.title}
                  </p>

                  {block.note && (
                    <p className="mt-0.5 text-xs text-text-secondary">
                      {block.note}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => toggleBlockLookingForward(block.id)}
                  aria-pressed={Boolean(block.lookingForward)}
                  aria-label={
                    block.lookingForward
                      ? `Unmark "${block.title}" as looking forward to`
                      : `Mark "${block.title}" as looking forward to`
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-muted"
                >
                  <Heart
                    className="h-3.5 w-3.5"
                    style={
                      block.lookingForward
                        ? { color: 'var(--cat-health)' }
                        : undefined
                    }
                    fill={block.lookingForward ? 'var(--cat-health)' : 'none'}
                    aria-hidden="true"
                  />
                </button>

                <div
                  className="relative"
                  ref={menuOpen ? menuContainerRef : undefined}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenuId((cur) => (cur === block.id ? null : block.id))
                    }
                    aria-label={`Actions for ${block.title}`}
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary"
                  >
                    <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {menuOpen && (
                    <div
                      role="menu"
                      aria-label={`Actions for ${block.title}`}
                      className="absolute right-0 top-8 z-20 w-36 rounded-inner border border-border bg-surface-solid p-1 shadow-lg"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenMenuId(null);
                          const iv = blockToInterval(block);
                          const dur = Math.max(5, iv.end - iv.start);
                          startFocus(block.id, block.title, dur, {
                            blockEnd: block.end,
                            expanded: true,
                          });
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-text-primary hover:bg-surface-muted"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Start focus
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenMenuId(null);
                          onOpenEdit(block);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-text-primary hover:bg-surface-muted"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenMenuId(null);
                          deleteBlock(block.id);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium hover:bg-surface-muted"
                        style={{ color: 'var(--danger)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
