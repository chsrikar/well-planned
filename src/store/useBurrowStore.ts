import { create } from 'zustand';
import type {
  ActiveTab,
  Block,
  Category,
  DailyPriority,
  Note,
  NoteTint,
  Ritual,
  RitualIcon,
  RitualLogs,
  Settings,
  Task,
  ThemePreference,
  WeekIntention,
} from './types';
import { getFocusMetrics, type FocusSession } from '../lib/focusMath';
import {
  createSampleData,
  DEFAULT_RITUALS,
  DEFAULT_SETTINGS,
  SAMPLE_ID_PREFIX,
} from '../lib/seed';
import {
  loadPersistedState,
  savePersistedState,
  subscribeCrossTabSync,
  type PersistedState,
} from '../lib/storage';
import { parseSmartTask } from '../lib/taskParser';
import { getTodayDateStr } from '../lib/time';

export type { FocusSession };

interface BurrowState {
  blocks: Block[];
  tasks: Task[];
  intentions: WeekIntention[];
  priorities: DailyPriority[];
  rituals: Ritual[];
  ritualLogs: RitualLogs;
  notes: Note[];
  settings: Settings;
  theme: ThemePreference;
  namePromptDismissed: boolean;

  activeTab: ActiveTab;
  selectedDate: string;
  focusSession: FocusSession | null;
  miniWindowOpen: boolean;

  // Actions
  setActiveTab: (tab: ActiveTab) => void;
  setSelectedDate: (date: string) => void;
  setTheme: (theme: ThemePreference) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  dismissNamePrompt: () => void;

  addBlock: (block: Omit<Block, 'id'>) => Block;
  addBlocksBatch: (blocks: Omit<Block, 'id'>[]) => Block[];
  updateBlock: (id: string, patch: Partial<Omit<Block, 'id'>>) => void;
  deleteBlock: (id: string) => void;
  toggleBlockDone: (id: string) => void;
  toggleBlockLookingForward: (id: string) => void;

  addTask: (
    rawOrInput:
      | string
      | {
          title: string;
          durationMinutes?: number;
          category?: Category;
          important?: boolean;
        },
  ) => void;
  toggleTaskDone: (id: string) => void;
  deleteTask: (id: string) => void;

  addIntention: (isoWeek: string, text: string) => void;
  toggleIntentionDone: (id: string) => void;
  deleteIntention: (id: string) => void;

  addPriority: (
    date: string,
    title: string,
    opts?: { durationMinutes?: number; category?: Category; linkedBlockId?: string },
  ) => void;
  togglePriorityDone: (id: string) => void;
  deletePriority: (id: string) => void;
  linkPriorityToBlock: (id: string, blockId: string) => void;

  toggleRitualForDate: (date: string, ritualId: string) => void;
  addRitual: (label: string, icon: RitualIcon) => void;
  deleteRitual: (id: string) => void;

  addNote: (input: { title?: string; body: string; tint?: NoteTint; pinned?: boolean }) => void;
  updateNote: (id: string, patch: Partial<Omit<Note, 'id' | 'createdAt'>>) => void;
  deleteNote: (id: string) => void;
  toggleNotePin: (id: string) => void;

  clearSampleData: () => void;

  // Focus timer & mini window actions
  startFocus: (
    blockId: string,
    blockTitle: string,
    durationMinutes: number,
    opts?: { blockEnd?: string; expanded?: boolean },
  ) => void;
  pauseFocus: () => void;
  resumeFocus: () => void;
  extendFocus: (minutes: number) => void;
  setFocusDuration: (minutes: number) => void;
  setFocusExpanded: (expanded: boolean) => void;
  stopAndSaveFocus: () => void;
  endFocus: () => void;
  completeFocusIfExpired: () => boolean;
  setMiniWindowOpen: (open: boolean) => void;
  syncFromStorage: () => void;
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizePersisted(existing: PersistedState): Required<PersistedState> {
  return {
    version: 1,
    blocks: Array.isArray(existing.blocks) ? existing.blocks : [],
    tasks: Array.isArray(existing.tasks) ? existing.tasks : [],
    intentions: Array.isArray(existing.intentions) ? existing.intentions : [],
    priorities: Array.isArray(existing.priorities) ? existing.priorities : [],
    rituals:
      Array.isArray(existing.rituals) && existing.rituals.length > 0
        ? existing.rituals
        : DEFAULT_RITUALS,
    ritualLogs: existing.ritualLogs ?? {},
    notes: Array.isArray(existing.notes) ? existing.notes : [],
    settings: {
      ...DEFAULT_SETTINGS,
      ...(existing.settings ?? {}),
    },
    theme: existing.theme ?? 'system',
    namePromptDismissed: Boolean(existing.namePromptDismissed),
    focusSession: existing.focusSession ?? null,
  };
}

function getInitialData(): Required<PersistedState> {
  const existing = loadPersistedState();
  if (existing) {
    return normalizePersisted(existing);
  }

  const seeded = createSampleData();
  const initial: Required<PersistedState> = {
    version: 1,
    blocks: seeded.blocks,
    tasks: seeded.tasks,
    intentions: seeded.intentions,
    priorities: seeded.priorities,
    rituals: seeded.rituals,
    ritualLogs: {},
    notes: seeded.notes,
    settings: { ...DEFAULT_SETTINGS },
    theme: 'system',
    namePromptDismissed: false,
    focusSession: null,
  };
  savePersistedState(initial);
  return initial;
}

function persistFromState(state: BurrowState): void {
  savePersistedState({
    version: 1,
    blocks: state.blocks,
    tasks: state.tasks,
    intentions: state.intentions,
    priorities: state.priorities,
    rituals: state.rituals,
    ritualLogs: state.ritualLogs,
    notes: state.notes,
    settings: state.settings,
    theme: state.theme,
    namePromptDismissed: state.namePromptDismissed,
    focusSession: state.focusSession,
  });
}

const initial = getInitialData();

export const useBurrowStore = create<BurrowState>((set, get) => ({
  blocks: initial.blocks,
  tasks: initial.tasks,
  intentions: initial.intentions,
  priorities: initial.priorities,
  rituals: initial.rituals,
  ritualLogs: initial.ritualLogs,
  notes: initial.notes,
  settings: initial.settings,
  theme: initial.theme,
  namePromptDismissed: initial.namePromptDismissed,

  activeTab: 'today',
  selectedDate: getTodayDateStr(),
  focusSession: initial.focusSession,
  miniWindowOpen: false,

  setActiveTab: (activeTab) => set({ activeTab }),
  setSelectedDate: (selectedDate) => set({ selectedDate }),

  setTheme: (theme) => {
    set({ theme });
    persistFromState(get());
  },

  updateSettings: (patch) => {
    set((s) => ({
      settings: { ...s.settings, ...patch },
      namePromptDismissed:
        patch.name !== undefined && patch.name.trim().length > 0
          ? true
          : s.namePromptDismissed,
    }));
    persistFromState(get());
  },

  dismissNamePrompt: () => {
    set({ namePromptDismissed: true });
    persistFromState(get());
  },

  addBlock: (blockInput) => {
    const newBlock: Block = {
      ...blockInput,
      id: createId('blk'),
    };
    set((s) => ({ blocks: [...s.blocks, newBlock] }));
    persistFromState(get());
    return newBlock;
  },

  addBlocksBatch: (blockInputs) => {
    const created: Block[] = blockInputs.map((b) => ({
      ...b,
      id: createId('blk'),
    }));
    if (created.length === 0) return created;
    set((s) => ({ blocks: [...s.blocks, ...created] }));
    persistFromState(get());
    return created;
  },

  updateBlock: (id, patch) => {
    set((s) => ({
      blocks: s.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      focusSession:
        s.focusSession && s.focusSession.blockId === id
          ? {
              ...s.focusSession,
              blockTitle: patch.title ?? s.focusSession.blockTitle,
              blockEnd: patch.end ?? s.focusSession.blockEnd,
            }
          : s.focusSession,
    }));
    persistFromState(get());
  },

  deleteBlock: (id) => {
    set((s) => ({
      blocks: s.blocks.filter((b) => b.id !== id),
      priorities: s.priorities.map((p) =>
        p.linkedBlockId === id ? { ...p, linkedBlockId: undefined } : p,
      ),
      focusSession:
        s.focusSession && s.focusSession.blockId === id ? null : s.focusSession,
    }));
    persistFromState(get());
  },

  toggleBlockDone: (id) => {
    set((s) => ({
      blocks: s.blocks.map((b) => (b.id === id ? { ...b, done: !b.done } : b)),
    }));
    persistFromState(get());
  },

  toggleBlockLookingForward: (id) => {
    set((s) => ({
      blocks: s.blocks.map((b) =>
        b.id === id ? { ...b, lookingForward: !b.lookingForward } : b,
      ),
    }));
    persistFromState(get());
  },

  addTask: (rawOrInput) => {
    const parsed =
      typeof rawOrInput === 'string'
        ? parseSmartTask(rawOrInput)
        : {
            title: rawOrInput.title.trim(),
            durationMinutes: rawOrInput.durationMinutes,
            category: rawOrInput.category,
            important: Boolean(rawOrInput.important),
          };
    if (!parsed.title) return;
    const task: Task = {
      id: createId('tsk'),
      title: parsed.title,
      done: false,
      createdAt: new Date().toISOString(),
      durationMinutes: parsed.durationMinutes,
      category: parsed.category,
      important: parsed.important || undefined,
    };
    set((s) => ({ tasks: [task, ...s.tasks] }));
    persistFromState(get());
  },

  toggleTaskDone: (id) => {
    set((s) => ({
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
    persistFromState(get());
  },

  deleteTask: (id) => {
    set((s) => ({
      tasks: s.tasks.filter((t) => t.id !== id),
    }));
    persistFromState(get());
  },

  addIntention: (isoWeek, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const intention: WeekIntention = {
      id: createId('int'),
      isoWeek,
      text: trimmed,
      done: false,
    };
    set((s) => ({ intentions: [...s.intentions, intention] }));
    persistFromState(get());
  },

  toggleIntentionDone: (id) => {
    set((s) => ({
      intentions: s.intentions.map((i) =>
        i.id === id ? { ...i, done: !i.done } : i,
      ),
    }));
    persistFromState(get());
  },

  deleteIntention: (id) => {
    set((s) => ({
      intentions: s.intentions.filter((i) => i.id !== id),
    }));
    persistFromState(get());
  },

  addPriority: (date, title, opts) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const priority: DailyPriority = {
      id: createId('pri'),
      date,
      title: trimmed,
      done: false,
      durationMinutes: opts?.durationMinutes,
      category: opts?.category,
      linkedBlockId: opts?.linkedBlockId,
    };
    set((s) => ({ priorities: [...s.priorities, priority] }));
    persistFromState(get());
  },

  togglePriorityDone: (id) => {
    set((s) => ({
      priorities: s.priorities.map((p) =>
        p.id === id ? { ...p, done: !p.done } : p,
      ),
    }));
    persistFromState(get());
  },

  deletePriority: (id) => {
    set((s) => ({
      priorities: s.priorities.filter((p) => p.id !== id),
    }));
    persistFromState(get());
  },

  linkPriorityToBlock: (id, blockId) => {
    set((s) => ({
      priorities: s.priorities.map((p) =>
        p.id === id ? { ...p, linkedBlockId: blockId } : p,
      ),
    }));
    persistFromState(get());
  },

  toggleRitualForDate: (date, ritualId) => {
    set((s) => {
      const current = s.ritualLogs[date] ?? [];
      const exists = current.includes(ritualId);
      const next = exists
        ? current.filter((id) => id !== ritualId)
        : [...current, ritualId];
      return {
        ritualLogs: { ...s.ritualLogs, [date]: next },
      };
    });
    persistFromState(get());
  },

  addRitual: (label, icon) => {
    const trimmed = label.trim();
    if (!trimmed) return;
    const ritual: Ritual = {
      id: createId('rit'),
      label: trimmed,
      icon,
    };
    set((s) => ({ rituals: [...s.rituals, ritual] }));
    persistFromState(get());
  },

  deleteRitual: (id) => {
    set((s) => ({
      rituals: s.rituals.filter((r) => r.id !== id),
    }));
    persistFromState(get());
  },

  addNote: ({ title, body, tint = 'neutral', pinned = false }) => {
    const cleanBody = body.trim();
    const cleanTitle = title?.trim() || undefined;
    if (!cleanBody && !cleanTitle) return;
    const nowIso = new Date().toISOString();
    const note: Note = {
      id: createId('nte'),
      title: cleanTitle,
      body: cleanBody,
      tint,
      pinned,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    set((s) => ({ notes: [note, ...s.notes] }));
    persistFromState(get());
  },

  updateNote: (id, patch) => {
    const nowIso = new Date().toISOString();
    set((s) => ({
      notes: s.notes.map((n) =>
        n.id === id ? { ...n, ...patch, updatedAt: nowIso } : n,
      ),
    }));
    persistFromState(get());
  },

  deleteNote: (id) => {
    set((s) => ({
      notes: s.notes.filter((n) => n.id !== id),
    }));
    persistFromState(get());
  },

  toggleNotePin: (id) => {
    const nowIso = new Date().toISOString();
    set((s) => ({
      notes: s.notes.map((n) =>
        n.id === id ? { ...n, pinned: !n.pinned, updatedAt: nowIso } : n,
      ),
    }));
    persistFromState(get());
  },

  clearSampleData: () => {
    set((s) => ({
      blocks: s.blocks.filter((b) => !b.id.startsWith(SAMPLE_ID_PREFIX)),
      tasks: s.tasks.filter((t) => !t.id.startsWith(SAMPLE_ID_PREFIX)),
      intentions: s.intentions.filter(
        (i) => !i.id.startsWith(SAMPLE_ID_PREFIX),
      ),
      priorities: s.priorities.filter(
        (p) => !p.id.startsWith(SAMPLE_ID_PREFIX),
      ),
      notes: s.notes.filter((n) => !n.id.startsWith(SAMPLE_ID_PREFIX)),
      focusSession:
        s.focusSession && s.focusSession.blockId.startsWith(SAMPLE_ID_PREFIX)
          ? null
          : s.focusSession,
    }));
    persistFromState(get());
  },

  startFocus: (blockId, blockTitle, durationMinutes, opts) => {
    const secs = Math.max(60, Math.round(durationMinutes * 60));
    const nowMs = Date.now();
    set({
      focusSession: {
        blockId,
        blockTitle,
        blockEnd: opts?.blockEnd,
        totalSeconds: secs,
        endsAtMs: nowMs + secs * 1000,
        pausedRemainingSeconds: secs,
        elapsedSecondsBase: 0,
        runningSinceMs: nowMs,
        running: true,
        completed: false,
        expanded: opts?.expanded ?? true,
      },
    });
    persistFromState(get());
  },

  pauseFocus: () => {
    const cur = get().focusSession;
    if (!cur || !cur.running || cur.completed) return;
    const nowMs = Date.now();
    const { remainingSeconds, elapsedSeconds } = getFocusMetrics(cur, nowMs);
    set({
      focusSession: {
        ...cur,
        running: false,
        endsAtMs: null,
        runningSinceMs: null,
        pausedRemainingSeconds: remainingSeconds,
        elapsedSecondsBase: elapsedSeconds,
      },
    });
    persistFromState(get());
  },

  resumeFocus: () => {
    const cur = get().focusSession;
    if (!cur || cur.running || cur.completed) return;
    const nowMs = Date.now();
    const rem = Math.max(1, cur.pausedRemainingSeconds);
    set({
      focusSession: {
        ...cur,
        running: true,
        endsAtMs: nowMs + rem * 1000,
        runningSinceMs: nowMs,
      },
    });
    persistFromState(get());
  },

  extendFocus: (minutes) => {
    const cur = get().focusSession;
    if (!cur) return;
    const addSecs = Math.round(minutes * 60);
    const nowMs = Date.now();
    const { remainingSeconds, elapsedSeconds } = getFocusMetrics(cur, nowMs);
    const nextRemaining = remainingSeconds + addSecs;

    set({
      focusSession: {
        ...cur,
        totalSeconds: cur.totalSeconds + addSecs,
        pausedRemainingSeconds: nextRemaining,
        elapsedSecondsBase: elapsedSeconds,
        runningSinceMs: cur.running ? nowMs : null,
        endsAtMs: cur.running ? nowMs + nextRemaining * 1000 : null,
        completed: false,
      },
    });
    persistFromState(get());
  },

  setFocusDuration: (minutes) => {
    const cur = get().focusSession;
    if (!cur) return;
    const secs = Math.max(60, Math.round(minutes * 60));
    const nowMs = Date.now();
    set({
      focusSession: {
        ...cur,
        totalSeconds: secs,
        pausedRemainingSeconds: secs,
        elapsedSecondsBase: 0,
        runningSinceMs: cur.running ? nowMs : null,
        endsAtMs: cur.running ? nowMs + secs * 1000 : null,
        completed: false,
      },
    });
    persistFromState(get());
  },

  setFocusExpanded: (expanded) => {
    const cur = get().focusSession;
    if (!cur) return;
    set({
      focusSession: { ...cur, expanded },
    });
    persistFromState(get());
  },

  stopAndSaveFocus: () => {
    const cur = get().focusSession;
    if (!cur) return;
    const { elapsedSeconds } = getFocusMetrics(cur, Date.now());
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    set((s) => ({
      blocks: s.blocks.map((b) =>
        b.id === cur.blockId
          ? { ...b, actualMinutes: (b.actualMinutes ?? 0) + mins }
          : b,
      ),
      focusSession: null,
      miniWindowOpen: false,
    }));
    persistFromState(get());
  },

  endFocus: () => {
    set({ focusSession: null, miniWindowOpen: false });
    persistFromState(get());
  },

  completeFocusIfExpired: () => {
    const cur = get().focusSession;
    if (!cur || !cur.running || cur.completed || cur.endsAtMs === null) {
      return false;
    }
    const nowMs = Date.now();
    if (nowMs < cur.endsAtMs) return false;
    const { elapsedSeconds } = getFocusMetrics(cur, cur.endsAtMs);
    set({
      focusSession: {
        ...cur,
        running: false,
        completed: true,
        endsAtMs: null,
        runningSinceMs: null,
        pausedRemainingSeconds: 0,
        elapsedSecondsBase: elapsedSeconds,
      },
    });
    persistFromState(get());
    return true;
  },

  setMiniWindowOpen: (miniWindowOpen) => set({ miniWindowOpen }),

  syncFromStorage: () => {
    const existing = loadPersistedState();
    if (!existing) return;
    const next = normalizePersisted(existing);
    set({
      blocks: next.blocks,
      tasks: next.tasks,
      intentions: next.intentions,
      priorities: next.priorities,
      rituals: next.rituals,
      ritualLogs: next.ritualLogs,
      notes: next.notes,
      settings: next.settings,
      theme: next.theme,
      namePromptDismissed: next.namePromptDismissed,
      focusSession: next.focusSession,
    });
  },
}));

// Cross-tab / multi-window real-time sync
if (typeof window !== 'undefined') {
  subscribeCrossTabSync(() => {
    useBurrowStore.getState().syncFromStorage();
  });
}

export function hasAnySampleData(state: {
  blocks: Block[];
  tasks: Task[];
  intentions: WeekIntention[];
  priorities?: DailyPriority[];
  notes?: Note[];
}): boolean {
  return (
    state.blocks.some((b) => b.id.startsWith(SAMPLE_ID_PREFIX)) ||
    state.tasks.some((t) => t.id.startsWith(SAMPLE_ID_PREFIX)) ||
    state.intentions.some((i) => i.id.startsWith(SAMPLE_ID_PREFIX)) ||
    Boolean(state.priorities?.some((p) => p.id.startsWith(SAMPLE_ID_PREFIX))) ||
    Boolean(state.notes?.some((n) => n.id.startsWith(SAMPLE_ID_PREFIX)))
  );
}
