import { useEffect, useState } from 'react';
import {
  Check,
  Maximize2,
  Pause,
  PictureInPicture2,
  Play,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CategoryChip } from '../../components/CategoryChip';
import { getFocusMetrics } from '../../lib/focusMath';
import {
  blockToInterval,
  currentBlock,
  formatDuration,
  getNowMinutes,
  getTodayDateStr,
  nextBlock,
} from '../../lib/time';
import { useBurrowStore } from '../../store/useBurrowStore';

interface RightNowCardProps {
  now: Date;
}

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RightNowCard({ now }: RightNowCardProps) {
  const blocks = useBurrowStore((s) => s.blocks);
  const settings = useBurrowStore((s) => s.settings);
  const focusSession = useBurrowStore((s) => s.focusSession);
  const miniWindowOpen = useBurrowStore((s) => s.miniWindowOpen);
  const toggleBlockDone = useBurrowStore((s) => s.toggleBlockDone);
  const updateSettings = useBurrowStore((s) => s.updateSettings);
  const startFocus = useBurrowStore((s) => s.startFocus);
  const pauseFocus = useBurrowStore((s) => s.pauseFocus);
  const resumeFocus = useBurrowStore((s) => s.resumeFocus);
  const setFocusExpanded = useBurrowStore((s) => s.setFocusExpanded);
  const stopAndSaveFocus = useBurrowStore((s) => s.stopAndSaveFocus);
  const setMiniWindowOpen = useBurrowStore((s) => s.setMiniWindowOpen);

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setNowMs(Date.now());
    if (!focusSession?.running) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [focusSession?.running]);

  const todayStr = getTodayDateStr(now);
  const todayBlocks = blocks.filter((b) => b.date === todayStr);
  const nowMinutes = getNowMinutes(now);

  const activeBlock = currentBlock(todayBlocks, nowMinutes);
  const upcoming = nextBlock(todayBlocks, nowMinutes);

  const controlsRight = (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => {
          const next = !miniWindowOpen;
          setMiniWindowOpen(next);
          if (next) {
            window.dispatchEvent(new CustomEvent('burrow:open-mini-window'));
          }
        }}
        aria-pressed={miniWindowOpen}
        aria-label={miniWindowOpen ? 'Close mini window' : 'Open mini window'}
        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
          miniWindowOpen
            ? 'bg-surface-muted text-text-primary'
            : 'text-text-secondary hover:bg-surface-muted hover:text-text-primary'
        }`}
      >
        <PictureInPicture2 className="h-3 w-3" aria-hidden="true" />
        <span className="hidden sm:inline">Mini window</span>
      </button>
      <button
        type="button"
        onClick={() => updateSettings({ chime: !settings.chime })}
        aria-label={
          settings.chime ? 'Turn off focus end chime' : 'Turn on focus end chime'
        }
        title={settings.chime ? 'Soft chime on' : 'Soft chime off'}
        className="flex h-7 w-7 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary"
      >
        {settings.chime ? (
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );

  // Active Focus Mode view (compact card when minimized)
  if (focusSession) {
    const metrics = getFocusMetrics(focusSession, nowMs);

    return (
      <section
        aria-label="Focus timer"
        className="burrow-card flex flex-col justify-between gap-3.5 p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--accent-primary-soft)',
              color: 'var(--cat-focus-text)',
            }}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            />
            {focusSession.completed ? 'Session complete' : 'Focus mode'}
          </span>

          <div className="flex items-center gap-1">
            {controlsRight}
            <button
              type="button"
              onClick={() => setFocusExpanded(true)}
              aria-label="Expand focus timer"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-muted hover:text-text-primary"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="truncate text-sm font-medium text-text-primary">
            {focusSession.blockTitle}
          </p>
          <p className="font-serif text-3xl font-medium tabular-nums tracking-tight text-text-primary">
            {formatTimer(metrics.remainingSeconds)}
          </p>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
            role="progressbar"
            aria-valuenow={Math.round(metrics.progressPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Focus session progress"
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${metrics.progressPct}%`,
                backgroundColor: 'var(--accent-primary)',
              }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!focusSession.completed &&
            (focusSession.running ? (
              <button
                type="button"
                onClick={pauseFocus}
                className="burrow-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium"
              >
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={resumeFocus}
                className="burrow-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Resume
              </button>
            ))}

          <button
            type="button"
            onClick={stopAndSaveFocus}
            className="inline-flex items-center justify-center gap-1.5 rounded-inner border border-border bg-bg px-3 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
          >
            <Square className="h-3 w-3" aria-hidden="true" />
            Stop &amp; save
          </button>
        </div>
      </section>
    );
  }

  // Active current block view
  if (activeBlock) {
    const iv = blockToInterval(activeBlock);
    const totalMins = Math.max(1, iv.end - iv.start);
    const elapsedMins = Math.max(0, nowMinutes - iv.start);
    const remainingMins = Math.max(1, iv.end - nowMinutes);
    const progressPct = Math.min(100, Math.max(0, (elapsedMins / totalMins) * 100));

    return (
      <section
        aria-label="Right now"
        className="burrow-card flex flex-col justify-between gap-3.5 p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-text-secondary">
            Right <strong className="font-semibold text-text-primary">now</strong>
          </span>
          <div className="flex items-center gap-1.5">
            {controlsRight}
            <span className="text-xs font-medium tabular-nums text-text-secondary">
              {formatDuration(remainingMins)}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h2
              className={`font-serif text-lg font-medium leading-snug text-text-primary ${
                activeBlock.done ? 'line-through opacity-70' : ''
              }`}
            >
              {activeBlock.title}
            </h2>
            <CategoryChip category={activeBlock.category} />
          </div>

          <p className="text-xs text-text-secondary">
            {activeBlock.start} – {activeBlock.end} ·{' '}
            <span className="font-medium text-text-primary">
              {remainingMins} min left
            </span>
          </p>

          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
            role="progressbar"
            aria-valuenow={Math.round(progressPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Elapsed block time"
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progressPct}%`,
                backgroundColor: 'var(--highlight)',
              }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              startFocus(activeBlock.id, activeBlock.title, remainingMins, {
                blockEnd: activeBlock.end,
                expanded: true,
              })
            }
            className="burrow-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Start focus
          </button>

          {remainingMins > 25 && (
            <button
              type="button"
              onClick={() =>
                startFocus(activeBlock.id, activeBlock.title, 25, {
                  blockEnd: activeBlock.end,
                  expanded: true,
                })
              }
              title="Start a 25-minute focus sprint"
              className="rounded-inner border border-border bg-bg px-2.5 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              25m
            </button>
          )}

          <button
            type="button"
            onClick={() => toggleBlockDone(activeBlock.id)}
            aria-pressed={activeBlock.done}
            className={`inline-flex items-center justify-center gap-1 rounded-inner border px-3 py-1.5 text-xs font-medium transition-colors ${
              activeBlock.done
                ? 'border-transparent text-text-primary'
                : 'border-border bg-bg text-text-secondary hover:text-text-primary'
            }`}
            style={
              activeBlock.done
                ? {
                    backgroundColor: 'var(--accent-primary-soft)',
                    color: 'var(--cat-focus-text)',
                  }
                : undefined
            }
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Done
          </button>
        </div>

        {upcoming && (
          <p className="border-t border-border/70 pt-2 text-[11px] text-text-secondary">
            Next · {upcoming.start}{' '}
            <span className="font-medium text-text-primary">{upcoming.title}</span>
          </p>
        )}
      </section>
    );
  }

  // Nothing scheduled right now
  const nextIv = upcoming ? blockToInterval(upcoming) : null;
  const minsUntilNext = nextIv ? Math.max(1, nextIv.start - nowMinutes) : 0;

  return (
    <section
      aria-label="Right now"
      className="burrow-card flex flex-col justify-between gap-3.5 p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-text-secondary">
          Right <strong className="font-semibold text-text-primary">now</strong>
        </span>
        {controlsRight}
      </div>

      <div className="space-y-1">
        <h2 className="font-serif text-xl font-medium text-text-primary">
          Free time
        </h2>
        {upcoming ? (
          <p className="text-xs leading-relaxed text-text-secondary">
            Next · {upcoming.start}{' '}
            <span className="font-medium text-text-primary">{upcoming.title}</span>{' '}
            (in{' '}
            <span style={{ color: 'var(--accent-primary)' }} className="font-medium">
              {formatDuration(minsUntilNext)}
            </span>
            )
          </p>
        ) : (
          <p className="text-xs leading-relaxed text-text-secondary">
            Nothing else scheduled today. Enjoy the quiet.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            startFocus('free-focus', 'Focus sprint', 25, {
              expanded: true,
            })
          }
          className="burrow-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          Start 25m focus
        </button>
      </div>
    </section>
  );
}
