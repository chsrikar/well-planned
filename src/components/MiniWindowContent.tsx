import {
  Briefcase,
  Check,
  Coffee,
  ExternalLink,
  Heart,
  Pause,
  Play,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { CATEGORY_META } from '../lib/copy';
import { getFocusMetrics } from '../lib/focusMath';
import {
  blockToInterval,
  currentBlock,
  getNowMinutes,
  getTodayDateStr,
  nextBlock,
} from '../lib/time';
import type { Category } from '../store/types';
import { useBurrowStore } from '../store/useBurrowStore';

const CATEGORY_ICON: Record<Category, typeof Briefcase> = {
  focus: Briefcase,
  meeting: Users,
  personal: Sparkles,
  health: Heart,
  break: Coffee,
};

interface MiniWindowContentProps {
  nowMs: number;
  isStandaloneWindow?: boolean;
  onClose?: () => void;
  onPopOut?: () => void;
  onDragHandlePointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
}

export function MiniWindowContent({
  nowMs,
  isStandaloneWindow = false,
  onClose,
  onPopOut,
  onDragHandlePointerDown,
}: MiniWindowContentProps) {
  const blocks = useBurrowStore((s) => s.blocks);
  const focusSession = useBurrowStore((s) => s.focusSession);
  const extendFocus = useBurrowStore((s) => s.extendFocus);
  const pauseFocus = useBurrowStore((s) => s.pauseFocus);
  const resumeFocus = useBurrowStore((s) => s.resumeFocus);
  const toggleBlockDone = useBurrowStore((s) => s.toggleBlockDone);
  const stopAndSaveFocus = useBurrowStore((s) => s.stopAndSaveFocus);

  const nowDate = new Date(nowMs);
  const todayStr = getTodayDateStr(nowDate);
  const todayBlocks = blocks.filter((b) => b.date === todayStr);
  const nowMins = getNowMinutes(nowDate);
  const liveBlock = currentBlock(todayBlocks, nowMins);
  const upcoming = nextBlock(todayBlocks, nowMins);

  const metrics = focusSession ? getFocusMetrics(focusSession, nowMs) : null;

  const activeData = focusSession
    ? {
        blockId: focusSession.blockId,
        title: focusSession.blockTitle,
        until: focusSession.blockEnd
          ? `until ${focusSession.blockEnd}`
          : focusSession.running
            ? 'focus active'
            : 'paused',
        minsLeft: Math.max(1, Math.ceil((metrics?.remainingSeconds ?? 0) / 60)),
        pct: metrics?.progressPct ?? 0,
        category: blocks.find((b) => b.id === focusSession.blockId)?.category,
        isFocus: true,
        running: focusSession.running,
        completed: focusSession.completed,
      }
    : liveBlock
      ? (() => {
          const iv = blockToInterval(liveBlock);
          const total = Math.max(1, iv.end - iv.start);
          const elapsed = Math.max(0, nowMins - iv.start);
          return {
            blockId: liveBlock.id,
            title: liveBlock.title,
            until: `until ${liveBlock.end}`,
            minsLeft: Math.max(1, iv.end - nowMins),
            pct: Math.min(100, (elapsed / total) * 100),
            category: liveBlock.category,
            isFocus: false,
            running: false,
            completed: liveBlock.done,
          };
        })()
      : null;

  const UpcomingIcon = upcoming ? CATEGORY_ICON[upcoming.category] : null;

  return (
    <div className="flex h-full flex-col justify-between bg-surface-solid text-text-primary">
      {/* Window Header Bar (draggable when floating in-page) */}
      <div
        onPointerDown={onDragHandlePointerDown}
        className={`flex items-center justify-between border-b border-border/70 bg-surface-muted/60 px-3.5 py-2 text-[11px] font-medium text-text-secondary ${
          onDragHandlePointerDown ? 'cursor-grab active:cursor-grabbing select-none' : ''
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          />
          <span>Burrow</span>
        </div>

        <div className="flex items-center gap-1">
          {onPopOut && (
            <button
              type="button"
              onClick={onPopOut}
              aria-label="Pop out mini window"
              title="Float over other apps"
              className="rounded p-1 text-text-secondary hover:bg-surface-solid hover:text-text-primary"
            >
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
          {!isStandaloneWindow && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mini window"
              className="rounded p-1 text-text-secondary hover:bg-surface-solid hover:text-text-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="p-3.5">
        {activeData ? (
          <>
            <div className="flex items-center gap-3">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48">
                  <circle
                    cx="24"
                    cy="24"
                    r="20"
                    fill="none"
                    stroke="var(--surface-muted)"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="20"
                    fill="none"
                    stroke="var(--accent-primary)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={125.6}
                    strokeDashoffset={125.6 * (1 - activeData.pct / 100)}
                  />
                </svg>
                <span className="absolute text-xs font-semibold tabular-nums text-text-primary">
                  {activeData.completed ? '✓' : `${activeData.minsLeft}'`}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-text-secondary">
                  Right now · {activeData.until}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm font-semibold text-text-primary">
                  {activeData.category && (() => {
                    const Icon = CATEGORY_ICON[activeData.category];
                    return (
                      <Icon
                        className="h-3.5 w-3.5 shrink-0"
                        style={{
                          color: CATEGORY_META[activeData.category].dotVar,
                        }}
                        aria-hidden="true"
                      />
                    );
                  })()}
                  <span className="truncate">{activeData.title}</span>
                </p>
              </div>

              {activeData.isFocus && !activeData.completed && (
                <button
                  type="button"
                  onClick={activeData.running ? pauseFocus : resumeFocus}
                  aria-label={activeData.running ? 'Pause focus' : 'Resume focus'}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-bg text-text-secondary hover:text-text-primary"
                >
                  {activeData.running ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2">
              {activeData.isFocus && (
                <button
                  type="button"
                  onClick={() => extendFocus(15)}
                  className="flex-1 rounded-inner border border-border bg-bg py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-surface-muted"
                >
                  +15 min
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  toggleBlockDone(activeData.blockId);
                  if (activeData.isFocus) stopAndSaveFocus();
                }}
                className="burrow-btn-primary inline-flex flex-1 items-center justify-center gap-1 py-1.5 text-xs font-medium"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Done
              </button>
            </div>
          </>
        ) : (
          <div className="py-3 text-center">
            <p className="text-sm font-medium text-text-primary">
              Free time right now
            </p>
            <p className="mt-0.5 text-xs text-text-secondary">
              Unscheduled breathing room
            </p>
          </div>
        )}

        {upcoming && (
          <p className="mt-3 flex items-center gap-1.5 truncate border-t border-border/70 pt-2 text-[11px] text-text-secondary">
            <span>Next · {upcoming.start}</span>
            {UpcomingIcon && (
              <UpcomingIcon
                className="h-3 w-3 shrink-0"
                style={{ color: CATEGORY_META[upcoming.category].dotVar }}
                aria-hidden="true"
              />
            )}
            <span className="truncate font-medium text-text-primary">
              {upcoming.title}
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
