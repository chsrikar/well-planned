import { useCallback, useEffect, useState } from 'react';
import { AuthDialog } from './components/AuthDialog';
import { BlockDialog, type BlockDraft } from './components/BlockDialog';
import { BottomTabBar } from './components/BottomTabBar';
import { FocusOverlay } from './components/FocusOverlay';
import { MiniWindowContent } from './components/MiniWindowContent';
import { Navbar } from './components/Navbar';
import { SearchDialog } from './components/SearchDialog';
import { InsightsView } from './features/insights/InsightsView';
import { NotesView } from './features/notes/NotesView';
import { TasksView } from './features/tasks/TasksView';
import { TodayView } from './features/today/TodayView';
import { WeekView } from './features/week/WeekView';
import { playSoftChime } from './lib/chime';
import { formatMinutesToHHMM, freeGaps } from './lib/time';
import type { Block, Category } from './store/types';
import { useBurrowStore } from './store/useBurrowStore';

function StandaloneMiniWindow({ isDark }: { isDark: boolean }) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const focusRunning = useBurrowStore(
    (s) => Boolean(s.focusSession && s.focusSession.running),
  );
  const completeFocusIfExpired = useBurrowStore(
    (s) => s.completeFocusIfExpired,
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
      if (focusRunning) {
        const finished = completeFocusIfExpired();
        if (finished && useBurrowStore.getState().settings.chime) {
          playSoftChime();
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning, completeFocusIfExpired]);

  return (
    <div
      data-theme={isDark ? 'dark' : 'light'}
      className="h-dvh w-screen overflow-hidden bg-surface-solid"
    >
      <MiniWindowContent nowMs={nowMs} isStandaloneWindow />
    </div>
  );
}

export function App() {
  const activeTab = useBurrowStore((s) => s.activeTab);
  const selectedDate = useBurrowStore((s) => s.selectedDate);
  const blocks = useBurrowStore((s) => s.blocks);
  const settings = useBurrowStore((s) => s.settings);
  const theme = useBurrowStore((s) => s.theme);
  const focusRunning = useBurrowStore(
    (s) => Boolean(s.focusSession && s.focusSession.running),
  );
  const addBlock = useBurrowStore((s) => s.addBlock);
  const updateBlock = useBurrowStore((s) => s.updateBlock);
  const deleteBlock = useBurrowStore((s) => s.deleteBlock);
  const linkPriorityToBlock = useBurrowStore((s) => s.linkPriorityToBlock);
  const completeFocusIfExpired = useBurrowStore(
    (s) => s.completeFocusIfExpired,
  );

  const [now, setNow] = useState<Date>(() => new Date());
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [draft, setDraft] = useState<BlockDraft | null>(null);
  const [pendingPriorityId, setPendingPriorityId] = useState<string | null>(null);

  const isMiniPopup =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('mini') === '1';

  // Initialize Supabase auth & Realtime cloud sync in main window
  useEffect(() => {
    if (isMiniPopup) return;
    return useBurrowStore.getState().initAuthAndSync();
  }, [isMiniPopup]);

  // Sync system color-scheme preference & apply data-theme
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isDark = theme === 'dark' || (theme === 'system' && systemDark);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', theme);
    }
  }, [theme]);

  // Refresh system clock every 30 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Check focus expiration every second from authoritative timestamp
  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      const finished = completeFocusIfExpired();
      if (finished && useBurrowStore.getState().settings.chime) {
        playSoftChime();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning, completeFocusIfExpired]);

  const pickDefaultRange = useCallback(
    (date: string, durationMinutes = 60): { start: string; end: string } => {
      const dayBlocks = blocks.filter((b) => b.date === date);
      const gaps = freeGaps(dayBlocks, settings.dayStart, settings.dayEnd);
      const bestGap =
        gaps.find((g) => g.durationMinutes >= durationMinutes) ??
        gaps.find((g) => g.durationMinutes >= 20) ??
        gaps[0];
      if (bestGap) {
        const endMins = Math.min(
          bestGap.endMinutes,
          bestGap.startMinutes + durationMinutes,
        );
        return {
          start: bestGap.start,
          end: formatMinutesToHHMM(endMins),
        };
      }
      return { start: '09:00', end: '10:00' };
    },
    [blocks, settings.dayStart, settings.dayEnd],
  );

  const openAddDialogForDate = useCallback(
    (
      date: string,
      prefill?: {
        start?: string;
        end?: string;
        title?: string;
        category?: Category;
        durationMinutes?: number;
        priorityId?: string;
      },
    ) => {
      const fallback = pickDefaultRange(date, prefill?.durationMinutes ?? 60);
      setPendingPriorityId(prefill?.priorityId ?? null);
      setDraft({
        date,
        start: prefill?.start ?? fallback.start,
        end: prefill?.end ?? fallback.end,
        title: prefill?.title ?? '',
        category: prefill?.category ?? 'focus',
        note: '',
        done: false,
      });
      setDialogOpen(true);
    },
    [pickDefaultRange],
  );

  const openAddDialog = useCallback(
    (prefill?: {
      start?: string;
      end?: string;
      title?: string;
      category?: Category;
      durationMinutes?: number;
      priorityId?: string;
    }) => {
      openAddDialogForDate(selectedDate, prefill);
    },
    [openAddDialogForDate, selectedDate],
  );

  const openEditDialog = useCallback((block: Block) => {
    setPendingPriorityId(null);
    setDraft({
      id: block.id,
      date: block.date,
      start: block.start,
      end: block.end,
      title: block.title,
      category: block.category,
      note: block.note ?? '',
      done: block.done,
    });
    setDialogOpen(true);
  }, []);

  // Global keyboard shortcuts: Ctrl/Cmd+K -> Search, N -> Add Block
  useEffect(() => {
    if (isMiniPopup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }

      if (dialogOpen || searchOpen || authOpen) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() !== 'n') return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      e.preventDefault();
      openAddDialog();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMiniPopup, dialogOpen, searchOpen, authOpen, openAddDialog]);

  const handleSaveBlock = (saved: BlockDraft) => {
    if (saved.id) {
      updateBlock(saved.id, {
        title: saved.title,
        start: saved.start,
        end: saved.end,
        category: saved.category,
        note: saved.note,
      });
    } else {
      const created = addBlock({
        date: saved.date,
        start: saved.start,
        end: saved.end,
        title: saved.title,
        category: saved.category,
        note: saved.note,
        done: false,
      });
      if (pendingPriorityId) {
        linkPriorityToBlock(pendingPriorityId, created.id);
        setPendingPriorityId(null);
      }
    }
  };

  if (isMiniPopup) {
    return <StandaloneMiniWindow isDark={isDark} />;
  }

  return (
    <div className="min-h-dvh pb-24 md:pb-12">
      <Navbar
        isDark={isDark}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {activeTab === 'today' && (
          <TodayView
            now={now}
            onOpenAdd={(prefill) => openAddDialog(prefill)}
            onOpenEdit={openEditDialog}
          />
        )}

        {activeTab === 'week' && (
          <WeekView
            now={now}
            onOpenAddForDate={(date, prefill) =>
              openAddDialogForDate(date, prefill)
            }
            onOpenEditBlock={openEditDialog}
          />
        )}

        {activeTab === 'tasks' && (
          <TasksView
            now={now}
            onScheduleTask={(taskTitle, opts) => {
              openAddDialog({
                title: taskTitle,
                category: opts?.category,
                durationMinutes: opts?.durationMinutes,
              });
            }}
          />
        )}

        {activeTab === 'insights' && <InsightsView now={now} />}

        {activeTab === 'notes' && <NotesView />}
      </main>

      <BottomTabBar />

      <BlockDialog
        open={dialogOpen}
        draft={draft}
        dayBlocks={blocks}
        onClose={() => setDialogOpen(false)}
        onSave={handleSaveBlock}
        onDelete={deleteBlock}
      />

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
      <FocusOverlay now={now} />
    </div>
  );
}

export default App;
