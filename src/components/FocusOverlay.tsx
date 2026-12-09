import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  Square,
} from 'lucide-react';
import { getFocusMetrics } from '../lib/focusMath';
import { updateTabIndicator } from '../lib/tabIndicator';
import {
  blockToInterval,
  currentBlock,
  formatDuration,
  getNowMinutes,
  getTodayDateStr,
} from '../lib/time';
import { useBurrowStore } from '../store/useBurrowStore';
import { MiniWindowContent } from './MiniWindowContent';

interface FocusOverlayProps {
  now: Date;
}

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function FocusOverlay({ now }: FocusOverlayProps) {
  const blocks = useBurrowStore((s) => s.blocks);
  const focusSession = useBurrowStore((s) => s.focusSession);
  const miniWindowOpen = useBurrowStore((s) => s.miniWindowOpen);
  const pauseFocus = useBurrowStore((s) => s.pauseFocus);
  const resumeFocus = useBurrowStore((s) => s.resumeFocus);
  const extendFocus = useBurrowStore((s) => s.extendFocus);
  const setFocusDuration = useBurrowStore((s) => s.setFocusDuration);
  const setFocusExpanded = useBurrowStore((s) => s.setFocusExpanded);
  const stopAndSaveFocus = useBurrowStore((s) => s.stopAndSaveFocus);
  const setMiniWindowOpen = useBurrowStore((s) => s.setMiniWindowOpen);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pipContainer, setPipContainer] = useState<HTMLElement | null>(null);
  const pipWindowRef = useRef<Window | null>(null);
  const popupWindowRef = useRef<Window | null>(null);

  // Draggable offset for the in-page floating mini window
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
  } | null>(null);

  // High-resolution 1s tick whenever focus is running or mini-window is open
  useEffect(() => {
    setNowMs(Date.now());
    if (!focusSession?.running && !miniWindowOpen) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusSession?.running, miniWindowOpen]);

  const todayStr = getTodayDateStr(now);
  const todayBlocks = blocks.filter((b) => b.date === todayStr);
  const nowMins = getNowMinutes(now);
  const liveBlock = currentBlock(todayBlocks, nowMins);

  const metrics = focusSession ? getFocusMetrics(focusSession, nowMs) : null;

  // 1. Live Tab Title + Progress Ring Favicon
  useEffect(() => {
    if (focusSession && !focusSession.completed && metrics) {
      const minsLeft = Math.ceil(metrics.remainingSeconds / 60);
      const label =
        minsLeft >= 60
          ? formatDuration(minsLeft)
          : formatTimer(metrics.remainingSeconds);

      updateTabIndicator({
        active: true,
        title: focusSession.blockTitle,
        remainingText: label,
        progressPct: metrics.progressPct,
        accentHex: '#5E8C6A',
      });
      return;
    }

    if (liveBlock && !liveBlock.done) {
      const iv = blockToInterval(liveBlock);
      const total = Math.max(1, iv.end - iv.start);
      const elapsed = Math.max(0, nowMins - iv.start);
      const minsLeft = Math.max(1, iv.end - nowMins);
      updateTabIndicator({
        active: true,
        title: liveBlock.title,
        remainingText: formatDuration(minsLeft),
        progressPct: Math.min(100, (elapsed / total) * 100),
        accentHex: '#E3A857',
      });
      return;
    }

    updateTabIndicator({ active: false });
  }, [focusSession, metrics, liveBlock, nowMins]);

  // Esc minimizes expanded focus modal into the floating mini window
  useEffect(() => {
    if (!focusSession?.expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setFocusExpanded(false);
        setMiniWindowOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusSession?.expanded, setFocusExpanded, setMiniWindowOpen]);

  // Drag handlers for in-page floating mini window
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const start = dragStartRef.current;
      if (!start) return;
      setDragOffset({
        x: start.originX + (e.clientX - start.pointerX),
        y: start.originY + (e.clientY - start.pointerY),
      });
    };
    const onPointerUp = () => {
      dragStartRef.current = null;
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  // Open an OS-level Document PiP window (or detached ?mini=1 popup window)
  const openExternalMiniWindow = async () => {
    const docPip = (
      window as unknown as {
        documentPictureInPicture?: {
          requestWindow: (opts: { width: number; height: number }) => Promise<Window>;
        };
      }
    ).documentPictureInPicture;

    if (docPip) {
      try {
        if (pipWindowRef.current && !pipWindowRef.current.closed) {
          pipWindowRef.current.focus();
          return;
        }
        const pip = await docPip.requestWindow({ width: 340, height: 210 });
        pipWindowRef.current = pip;

        // Copy stylesheets into Document PiP so Tailwind & theme variables work identically
        for (const sheet of Array.from(document.styleSheets)) {
          try {
            const cssRules = Array.from(sheet.cssRules)
              .map((rule) => rule.cssText)
              .join('\n');
            const style = pip.document.createElement('style');
            style.textContent = cssRules;
            pip.document.head.appendChild(style);
          } catch {
            if (sheet.href) {
              const link = pip.document.createElement('link');
              link.rel = 'stylesheet';
              link.href = sheet.href;
              pip.document.head.appendChild(link);
            }
          }
        }

        const themeAttr = document.documentElement.getAttribute('data-theme');
        if (themeAttr) {
          pip.document.documentElement.setAttribute('data-theme', themeAttr);
        }

        pip.document.body.style.margin = '0';
        pip.document.body.style.backgroundColor = 'var(--bg)';
        const mount = pip.document.createElement('div');
        mount.style.height = '100vh';
        pip.document.body.appendChild(mount);
        setPipContainer(mount);

        pip.addEventListener('pagehide', () => {
          pipWindowRef.current = null;
          setPipContainer(null);
        });
        return;
      } catch {
        // Fall through to detached popup window
      }
    }

    // Detached popup window fallback (?mini=1) synced via BroadcastChannel + localStorage
    const url = new URL(window.location.href);
    url.searchParams.set('mini', '1');
    const popup = window.open(
      url.toString(),
      'burrow-mini-window',
      'popup=yes,width=350,height=225,resizable=yes',
    );
    if (popup) {
      popupWindowRef.current = popup;
      popup.focus();
    }
  };

  // Listen for synchronous user-gesture request to pop out external mini window
  useEffect(() => {
    const onOpenExternal = () => {
      void openExternalMiniWindow();
    };
    window.addEventListener('burrow:open-mini-window', onOpenExternal);
    return () =>
      window.removeEventListener('burrow:open-mini-window', onOpenExternal);
  });

  // Close PiP / popup if miniWindowOpen becomes false
  useEffect(() => {
    if (!miniWindowOpen) {
      if (pipWindowRef.current && !pipWindowRef.current.closed) {
        pipWindowRef.current.close();
        pipWindowRef.current = null;
        setPipContainer(null);
      }
      if (popupWindowRef.current && !popupWindowRef.current.closed) {
        popupWindowRef.current.close();
        popupWindowRef.current = null;
      }
    }
  }, [miniWindowOpen]);

  // Expanded Focus Ring Dialog
  const expandedModal =
    focusSession && focusSession.expanded ? (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) {
            setFocusExpanded(false);
            setMiniWindowOpen(true);
          }
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Focus timer"
          className="w-full max-w-sm rounded-[24px] border border-border bg-surface-solid p-6 text-center shadow-2xl"
        >
          <p className="text-[11px] font-semibold uppercase tracking-widest text-text-secondary">
            Focus
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-text-primary">
            {focusSession.blockTitle}
          </h2>

          {/* Preset pills */}
          {(() => {
            const targetBlock = blocks.find((b) => b.id === focusSession.blockId);
            const untilEndMins = targetBlock
              ? Math.max(5, blockToInterval(targetBlock).end - nowMins)
              : 45;
            const totalMins = Math.round(focusSession.totalSeconds / 60);
            const is25 = totalMins === 25;

            return (
              <div className="mt-3 inline-flex rounded-inner border border-border bg-bg p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setFocusDuration(untilEndMins)}
                  className={`rounded-lg px-3 py-1 font-medium transition-colors ${
                    !is25
                      ? 'bg-surface-solid text-text-primary shadow-sm'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {targetBlock ? 'Until block ends' : '45 min'}
                </button>
                <button
                  type="button"
                  onClick={() => setFocusDuration(25)}
                  className={`rounded-lg px-3 py-1 font-medium transition-colors ${
                    is25
                      ? 'bg-surface-solid text-text-primary shadow-sm'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  25 min
                </button>
              </div>
            );
          })()}

          {/* Circular Progress Ring */}
          {(() => {
            const radius = 78;
            const circumference = 2 * Math.PI * radius;
            const progress = (metrics?.progressPct ?? 0) / 100;
            const dashOffset =
              circumference * (1 - Math.min(1, Math.max(0, progress)));

            return (
              <div className="relative mx-auto my-6 flex h-44 w-44 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 180 180">
                  <circle
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke="var(--surface-muted)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke="var(--accent-primary)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-serif text-4xl font-medium tabular-nums text-text-primary">
                    {formatTimer(metrics?.remainingSeconds ?? 0)}
                  </span>
                  <span className="mt-0.5 text-xs text-text-secondary">
                    {focusSession.completed
                      ? 'Complete'
                      : focusSession.running
                        ? 'Focusing'
                        : 'Paused'}
                  </span>
                </div>
              </div>
            );
          })()}

          <div className="flex flex-wrap items-center justify-center gap-2">
            {!focusSession.completed ? (
              focusSession.running ? (
                <button
                  type="button"
                  onClick={pauseFocus}
                  className="burrow-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium"
                >
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resumeFocus}
                  className="burrow-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Resume
                </button>
              )
            ) : null}

            <button
              type="button"
              onClick={() => extendFocus(15)}
              className="inline-flex items-center gap-1 rounded-inner border border-border bg-bg px-3 py-2 text-xs font-medium text-text-primary transition-colors hover:bg-surface-muted"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              15 min
            </button>

            <button
              type="button"
              onClick={stopAndSaveFocus}
              className="inline-flex items-center gap-1.5 rounded-inner border border-border bg-bg px-3 py-2 text-xs font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              <Square className="h-3 w-3" aria-hidden="true" />
              Stop &amp; save
            </button>

            <button
              type="button"
              onClick={() => {
                setFocusExpanded(false);
                setMiniWindowOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-inner px-3 py-2 text-xs font-medium text-text-secondary hover:bg-surface-muted hover:text-text-primary"
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              Minimize
            </button>

            <button
              type="button"
              onClick={() => {
                setFocusExpanded(false);
                setMiniWindowOpen(true);
                void openExternalMiniWindow();
              }}
              className="inline-flex items-center gap-1.5 rounded-inner px-3 py-2 text-xs font-medium text-text-secondary hover:bg-surface-muted hover:text-text-primary"
            >
              <PictureInPicture2 className="h-3.5 w-3.5" aria-hidden="true" />
              Float over apps
            </button>
          </div>
        </div>
      </div>
    ) : null;

  // In-page floating mini-window (only shown when PiP window isn't mounted)
  const showInPageFloating =
    miniWindowOpen && !pipContainer && (!focusSession || !focusSession.expanded);

  const inPageFloatingCard = showInPageFloating ? (
    <aside
      aria-label="Floating mini focus window"
      style={{
        transform: `translate(${dragOffset.x}px, ${dragOffset.y}px)`,
      }}
      className="fixed bottom-20 right-4 z-40 w-[304px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[18px] border border-border shadow-2xl md:bottom-5 md:right-5"
    >
      <MiniWindowContent
        nowMs={nowMs}
        onClose={() => setMiniWindowOpen(false)}
        onPopOut={() => void openExternalMiniWindow()}
        onDragHandlePointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          dragStartRef.current = {
            pointerX: e.clientX,
            pointerY: e.clientY,
            originX: dragOffset.x,
            originY: dragOffset.y,
          };
        }}
      />
    </aside>
  ) : null;

  return (
    <>
      {expandedModal}
      {inPageFloatingCard}
      {pipContainer &&
        createPortal(
          <MiniWindowContent
            nowMs={nowMs}
            isStandaloneWindow
            onClose={() => setMiniWindowOpen(false)}
          />,
          pipContainer,
        )}
    </>
  );
}
