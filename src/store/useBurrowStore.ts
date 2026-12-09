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
import { DEFAULT_RITUALS, DEFAULT_SETTINGS } from '../lib/seed';
import {
  loadPersistedState,
  savePersistedState,
  subscribeCrossTabSync,
  type PersistedState,
} from '../lib/storage';
import { supabase } from '../lib/supabase';
import {
  deleteBlockRemote,
  deleteIntentionRemote,
  deleteNoteRemote,
  deletePriorityRemote,
  deleteRitualRemote,
  deleteTaskRemote,
  fetchCloudWorkspace,
  generateUuid,
  importLocalWorkspaceToCloud,
  setRitualLogRemote,
  upsertBlockRemote,
  upsertBlocksBatchRemote,
  upsertIntentionRemote,
  upsertNoteRemote,
  upsertPriorityRemote,
  upsertProfileRemote,
  upsertRitualRemote,
  upsertTaskRemote,
} from '../lib/supabaseSync';
import { parseSmartTask } from '../lib/taskParser';
import { getTodayDateStr } from '../lib/time';

export type { FocusSession };

export interface AuthUser {
  id: string;
  email: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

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

  // Auth & cloud sync state
  user: AuthUser | null;
  authLoading: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;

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

  addNote: (input: {
    title?: string;
    body: string;
    tint?: NoteTint;
    pinned?: boolean;
  }) => void;
  updateNote: (id: string, patch: Partial<Omit<Note, 'id' | 'createdAt'>>) => void;
  deleteNote: (id: string) => void;
  toggleNotePin: (id: string) => void;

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

  // Cloud sync & auth lifecycle
  initAuthAndSync: () => () => void;
  refreshFromCloud: () => Promise<void>;
  importLocalToCloud: () => Promise<void>;
  signOut: () => Promise<void>;
}

const LEGACY_SAMPLE_PREFIX = 'sample-';

function stripLegacySample<T extends { id: string }>(items: unknown): T[] {
  if (!Array.isArray(items)) return [];
  return (items as T[]).filter(
    (item) => typeof item?.id === 'string' && !item.id.startsWith(LEGACY_SAMPLE_PREFIX),
  );
}

function normalizePersisted(existing: PersistedState): Required<PersistedState> {
  return {
    version: 1,
    blocks: stripLegacySample<Block>(existing.blocks),
    tasks: stripLegacySample<Task>(existing.tasks),
    intentions: stripLegacySample<WeekIntention>(existing.intentions),
    priorities: stripLegacySample<DailyPriority>(existing.priorities),
    rituals:
      Array.isArray(existing.rituals) && existing.rituals.length > 0
        ? existing.rituals
        : DEFAULT_RITUALS,
    ritualLogs: existing.ritualLogs ?? {},
    notes: stripLegacySample<Note>(existing.notes),
    settings: {
      ...DEFAULT_SETTINGS,
      ...(existing.settings ?? {}),
    },
    theme: existing.theme ?? 'system',
    namePromptDismissed: Boolean(existing.namePromptDismissed),
    focusSession:
      existing.focusSession &&
      !existing.focusSession.blockId.startsWith(LEGACY_SAMPLE_PREFIX)
        ? existing.focusSession
        : null,
  };
}

function getInitialData(): Required<PersistedState> {
  const existing = loadPersistedState();
  if (existing) {
    const normalized = normalizePersisted(existing);
    savePersistedState(normalized);
    return normalized;
  }

  const initial: Required<PersistedState> = {
    version: 1,
    blocks: [],
    tasks: [],
    intentions: [],
    priorities: [],
    rituals: DEFAULT_RITUALS,
    ritualLogs: {},
    notes: [],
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

export const useBurrowStore = create<BurrowState>((set, get) => {
  const runCloudWrite = (task: (userId: string) => Promise<void>) => {
    const user = get().user;
    if (!user || !supabase) return;

    set({ syncStatus: 'syncing', syncError: null });
    void task(user.id)
      .then(() => {
        set({
          syncStatus: 'synced',
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        });
      })
      .catch((err: unknown) => {
        const message =
          err instanceof Error ? err.message : 'Cloud sync failed';
        set({ syncStatus: 'error', syncError: message });
      });
  };

  return {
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

    user: null,
    authLoading: Boolean(supabase),
    syncStatus: 'idle',
    syncError: null,
    lastSyncedAt: null,

    setActiveTab: (activeTab) => set({ activeTab }),
    setSelectedDate: (selectedDate) => set({ selectedDate }),

    setTheme: (theme) => {
      set({ theme });
      persistFromState(get());
      runCloudWrite((uid) => upsertProfileRemote(uid, { theme }));
    },

    updateSettings: (patch) => {
      const nextDismissed =
        patch.name !== undefined && patch.name.trim().length > 0
          ? true
          : get().namePromptDismissed;

      set((s) => ({
        settings: { ...s.settings, ...patch },
        namePromptDismissed: nextDismissed,
      }));
      persistFromState(get());
      runCloudWrite((uid) =>
        upsertProfileRemote(uid, {
          ...patch,
          namePromptDismissed: nextDismissed,
        }),
      );
    },

    dismissNamePrompt: () => {
      set({ namePromptDismissed: true });
      persistFromState(get());
      runCloudWrite((uid) =>
        upsertProfileRemote(uid, { namePromptDismissed: true }),
      );
    },

    addBlock: (blockInput) => {
      const newBlock: Block = {
        ...blockInput,
        id: generateUuid(),
      };
      set((s) => ({ blocks: [...s.blocks, newBlock] }));
      persistFromState(get());
      runCloudWrite((uid) => upsertBlockRemote(uid, newBlock));
      return newBlock;
    },

    addBlocksBatch: (blockInputs) => {
      const created: Block[] = blockInputs.map((b) => ({
        ...b,
        id: generateUuid(),
      }));
      if (created.length === 0) return created;
      set((s) => ({ blocks: [...s.blocks, ...created] }));
      persistFromState(get());
      runCloudWrite((uid) => upsertBlocksBatchRemote(uid, created));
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
      const updated = get().blocks.find((b) => b.id === id);
      if (updated) {
        runCloudWrite((uid) => upsertBlockRemote(uid, updated));
      }
    },

    deleteBlock: (id) => {
      set((s) => ({
        blocks: s.blocks.filter((b) => b.id !== id),
        priorities: s.priorities.map((p) =>
          p.linkedBlockId === id ? { ...p, linkedBlockId: undefined } : p,
        ),
        focusSession:
          s.focusSession && s.focusSession.blockId === id
            ? null
            : s.focusSession,
      }));
      persistFromState(get());
      runCloudWrite((uid) => deleteBlockRemote(uid, id));
    },

    toggleBlockDone: (id) => {
      set((s) => ({
        blocks: s.blocks.map((b) => (b.id === id ? { ...b, done: !b.done } : b)),
      }));
      persistFromState(get());
      const updated = get().blocks.find((b) => b.id === id);
      if (updated) {
        runCloudWrite((uid) => upsertBlockRemote(uid, updated));
      }
    },

    toggleBlockLookingForward: (id) => {
      set((s) => ({
        blocks: s.blocks.map((b) =>
          b.id === id ? { ...b, lookingForward: !b.lookingForward } : b,
        ),
      }));
      persistFromState(get());
      const updated = get().blocks.find((b) => b.id === id);
      if (updated) {
        runCloudWrite((uid) => upsertBlockRemote(uid, updated));
      }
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
        id: generateUuid(),
        title: parsed.title,
        done: false,
        createdAt: new Date().toISOString(),
        durationMinutes: parsed.durationMinutes,
        category: parsed.category,
        important: parsed.important || undefined,
      };
      set((s) => ({ tasks: [task, ...s.tasks] }));
      persistFromState(get());
      runCloudWrite((uid) => upsertTaskRemote(uid, task));
    },

    toggleTaskDone: (id) => {
      set((s) => ({
        tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
      }));
      persistFromState(get());
      const updated = get().tasks.find((t) => t.id === id);
      if (updated) {
        runCloudWrite((uid) => upsertTaskRemote(uid, updated));
      }
    },

    deleteTask: (id) => {
      set((s) => ({
        tasks: s.tasks.filter((t) => t.id !== id),
      }));
      persistFromState(get());
      runCloudWrite((uid) => deleteTaskRemote(uid, id));
    },

    addIntention: (isoWeek, text) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const intention: WeekIntention = {
        id: generateUuid(),
        isoWeek,
        text: trimmed,
        done: false,
      };
      set((s) => ({ intentions: [...s.intentions, intention] }));
      persistFromState(get());
      runCloudWrite((uid) => upsertIntentionRemote(uid, intention));
    },

    toggleIntentionDone: (id) => {
      set((s) => ({
        intentions: s.intentions.map((i) =>
          i.id === id ? { ...i, done: !i.done } : i,
        ),
      }));
      persistFromState(get());
      const updated = get().intentions.find((i) => i.id === id);
      if (updated) {
        runCloudWrite((uid) => upsertIntentionRemote(uid, updated));
      }
    },

    deleteIntention: (id) => {
      set((s) => ({
        intentions: s.intentions.filter((i) => i.id !== id),
      }));
      persistFromState(get());
      runCloudWrite((uid) => deleteIntentionRemote(uid, id));
    },

    addPriority: (date, title, opts) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const priority: DailyPriority = {
        id: generateUuid(),
        date,
        title: trimmed,
        done: false,
        durationMinutes: opts?.durationMinutes,
        category: opts?.category,
        linkedBlockId: opts?.linkedBlockId,
      };
      set((s) => ({ priorities: [...s.priorities, priority] }));
      persistFromState(get());
      runCloudWrite((uid) => upsertPriorityRemote(uid, priority));
    },

    togglePriorityDone: (id) => {
      set((s) => ({
        priorities: s.priorities.map((p) =>
          p.id === id ? { ...p, done: !p.done } : p,
        ),
      }));
      persistFromState(get());
      const updated = get().priorities.find((p) => p.id === id);
      if (updated) {
        runCloudWrite((uid) => upsertPriorityRemote(uid, updated));
      }
    },

    deletePriority: (id) => {
      set((s) => ({
        priorities: s.priorities.filter((p) => p.id !== id),
      }));
      persistFromState(get());
      runCloudWrite((uid) => deletePriorityRemote(uid, id));
    },

    linkPriorityToBlock: (id, blockId) => {
      set((s) => ({
        priorities: s.priorities.map((p) =>
          p.id === id ? { ...p, linkedBlockId: blockId } : p,
        ),
      }));
      persistFromState(get());
      const updated = get().priorities.find((p) => p.id === id);
      if (updated) {
        runCloudWrite((uid) => upsertPriorityRemote(uid, updated));
      }
    },

    toggleRitualForDate: (date, ritualId) => {
      let nextCompleted = false;
      set((s) => {
        const current = s.ritualLogs[date] ?? [];
        const exists = current.includes(ritualId);
        nextCompleted = !exists;
        const next = exists
          ? current.filter((id) => id !== ritualId)
          : [...current, ritualId];
        return {
          ritualLogs: { ...s.ritualLogs, [date]: next },
        };
      });
      persistFromState(get());
      runCloudWrite((uid) =>
        setRitualLogRemote(uid, ritualId, date, nextCompleted),
      );
    },

    addRitual: (label, icon) => {
      const trimmed = label.trim();
      if (!trimmed) return;
      const ritual: Ritual = {
        id: generateUuid(),
        label: trimmed,
        icon,
      };
      set((s) => ({ rituals: [...s.rituals, ritual] }));
      persistFromState(get());
      runCloudWrite((uid) => upsertRitualRemote(uid, ritual));
    },

    deleteRitual: (id) => {
      set((s) => ({
        rituals: s.rituals.filter((r) => r.id !== id),
      }));
      persistFromState(get());
      runCloudWrite((uid) => deleteRitualRemote(uid, id));
    },

    addNote: ({ title, body, tint = 'neutral', pinned = false }) => {
      const cleanBody = body.trim();
      const cleanTitle = title?.trim() || undefined;
      if (!cleanBody && !cleanTitle) return;
      const nowIso = new Date().toISOString();
      const note: Note = {
        id: generateUuid(),
        title: cleanTitle,
        body: cleanBody,
        tint,
        pinned,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      set((s) => ({ notes: [note, ...s.notes] }));
      persistFromState(get());
      runCloudWrite((uid) => upsertNoteRemote(uid, note));
    },

    updateNote: (id, patch) => {
      const nowIso = new Date().toISOString();
      set((s) => ({
        notes: s.notes.map((n) =>
          n.id === id ? { ...n, ...patch, updatedAt: nowIso } : n,
        ),
      }));
      persistFromState(get());
      const updated = get().notes.find((n) => n.id === id);
      if (updated) {
        runCloudWrite((uid) => upsertNoteRemote(uid, updated));
      }
    },

    deleteNote: (id) => {
      set((s) => ({
        notes: s.notes.filter((n) => n.id !== id),
      }));
      persistFromState(get());
      runCloudWrite((uid) => deleteNoteRemote(uid, id));
    },

    toggleNotePin: (id) => {
      const nowIso = new Date().toISOString();
      set((s) => ({
        notes: s.notes.map((n) =>
          n.id === id ? { ...n, pinned: !n.pinned, updatedAt: nowIso } : n,
        ),
      }));
      persistFromState(get());
      const updated = get().notes.find((n) => n.id === id);
      if (updated) {
        runCloudWrite((uid) => upsertNoteRemote(uid, updated));
      }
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
      const updated = get().blocks.find((b) => b.id === cur.blockId);
      if (updated) {
        runCloudWrite((uid) => upsertBlockRemote(uid, updated));
      }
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

    refreshFromCloud: async () => {
      const user = get().user;
      if (!user || !supabase) return;
      set({ syncStatus: 'syncing', syncError: null });
      try {
        const cloud = await fetchCloudWorkspace(user.id);
        set({
          blocks: cloud.blocks,
          tasks: cloud.tasks,
          intentions: cloud.intentions,
          priorities: cloud.priorities,
          rituals: cloud.rituals,
          ritualLogs: cloud.ritualLogs,
          notes: cloud.notes,
          settings: cloud.settings,
          theme: cloud.theme,
          namePromptDismissed: cloud.namePromptDismissed,
          syncStatus: 'synced',
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        });
        persistFromState(get());
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to load cloud data';
        set({ syncStatus: 'error', syncError: message });
      }
    },

    importLocalToCloud: async () => {
      const user = get().user;
      if (!user || !supabase) return;
      set({ syncStatus: 'syncing', syncError: null });
      try {
        const s = get();
        await importLocalWorkspaceToCloud(user.id, {
          blocks: s.blocks,
          tasks: s.tasks,
          intentions: s.intentions,
          priorities: s.priorities,
          notes: s.notes,
          settings: s.settings,
          theme: s.theme,
          namePromptDismissed: s.namePromptDismissed,
        });
        await get().refreshFromCloud();
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Import to cloud failed';
        set({ syncStatus: 'error', syncError: message });
      }
    },

    signOut: async () => {
      if (supabase) {
        await supabase.auth.signOut();
      }
      set({
        user: null,
        syncStatus: 'idle',
        syncError: null,
        lastSyncedAt: null,
      });
    },

    initAuthAndSync: () => {
      if (!supabase) {
        set({ authLoading: false });
        return () => undefined;
      }

      const client = supabase;
      let realtimeChannel: ReturnType<typeof client.channel> | null = null;
      let refreshTimer: number | null = null;

      const subscribeRealtime = (userId: string) => {
        if (realtimeChannel) {
          void client.removeChannel(realtimeChannel);
          realtimeChannel = null;
        }
        const scheduleRefresh = () => {
          if (refreshTimer) window.clearTimeout(refreshTimer);
          refreshTimer = window.setTimeout(() => {
            void get().refreshFromCloud();
          }, 350);
        };

        const tables = [
          'profiles',
          'blocks',
          'tasks',
          'week_intentions',
          'daily_priorities',
          'rituals',
          'ritual_logs',
          'notes',
        ];

        const ch = client.channel(`burrow-sync-${userId}`);
        for (const table of tables) {
          const filter =
            table === 'profiles' ? `id=eq.${userId}` : `user_id=eq.${userId}`;
          ch.on(
            'postgres_changes',
            { event: '*', schema: 'public', table, filter },
            scheduleRefresh,
          );
        }
        realtimeChannel = ch.subscribe();
      };

      const handleSession = async (
        sessionUser: { id: string; email?: string } | null,
      ) => {
        if (!sessionUser) {
          if (realtimeChannel) {
            void client.removeChannel(realtimeChannel);
            realtimeChannel = null;
          }
          set({
            user: null,
            authLoading: false,
            syncStatus: 'idle',
          });
          return;
        }

        const authUser: AuthUser = {
          id: sessionUser.id,
          email: sessionUser.email ?? 'Signed in',
        };
        const prevUser = get().user;
        set({ user: authUser, authLoading: false });

        if (!prevUser || prevUser.id !== authUser.id) {
          // Check if cloud is empty & user has local non-sample data to migrate
          const localSnapshot = get();
          await localSnapshot.refreshFromCloud();
          const afterCloud = get();
          const cloudEmpty =
            afterCloud.blocks.length === 0 &&
            afterCloud.tasks.length === 0 &&
            afterCloud.intentions.length === 0 &&
            afterCloud.notes.length === 0;
          const hadLocalUserItems =
            localSnapshot.blocks.length > 0 ||
            localSnapshot.tasks.length > 0 ||
            localSnapshot.intentions.length > 0 ||
            localSnapshot.priorities.length > 0 ||
            localSnapshot.notes.length > 0;

          if (cloudEmpty && hadLocalUserItems) {
            await importLocalWorkspaceToCloud(authUser.id, {
              blocks: localSnapshot.blocks,
              tasks: localSnapshot.tasks,
              intentions: localSnapshot.intentions,
              priorities: localSnapshot.priorities,
              notes: localSnapshot.notes,
              settings: localSnapshot.settings,
              theme: localSnapshot.theme,
              namePromptDismissed: localSnapshot.namePromptDismissed,
            });
            await get().refreshFromCloud();
          }

          subscribeRealtime(authUser.id);
        }
      };

      void client.auth.getSession().then(({ data }) => {
        void handleSession(data.session?.user ?? null);
      });

      const {
        data: { subscription },
      } = client.auth.onAuthStateChange((_event, session) => {
        void handleSession(session?.user ?? null);
      });

      return () => {
        subscription.unsubscribe();
        if (refreshTimer) window.clearTimeout(refreshTimer);
        if (realtimeChannel) {
          void client.removeChannel(realtimeChannel);
        }
      };
    },
  };
});

// Cross-tab / multi-window real-time sync
if (typeof window !== 'undefined') {
  subscribeCrossTabSync(() => {
    useBurrowStore.getState().syncFromStorage();
  });
}
