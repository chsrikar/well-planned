import type {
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
} from '../store/types';
import { DEFAULT_RITUALS, DEFAULT_SETTINGS } from './seed';
import { supabase } from './supabase';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Raw Supabase row interfaces
interface ProfileRow {
  id: string;
  name: string;
  day_start: string;
  day_end: string;
  chime: boolean;
  theme: ThemePreference;
  name_prompt_dismissed: boolean;
}

interface BlockRow {
  id: string;
  user_id: string;
  date: string;
  start_time: string;
  end_time: string;
  title: string;
  category: Category;
  note: string | null;
  done: boolean;
  looking_forward: boolean;
  actual_minutes: number;
}

interface TaskRow {
  id: string;
  user_id: string;
  title: string;
  done: boolean;
  duration_minutes: number | null;
  category: Category | null;
  important: boolean;
  created_at: string;
}

interface IntentionRow {
  id: string;
  user_id: string;
  iso_week: string;
  text: string;
  done: boolean;
}

interface PriorityRow {
  id: string;
  user_id: string;
  date: string;
  title: string;
  done: boolean;
  duration_minutes: number | null;
  category: Category | null;
  linked_block_id: string | null;
}

interface RitualRow {
  id: string;
  user_id: string;
  label: string;
  icon: RitualIcon;
}

interface RitualLogRow {
  user_id: string;
  ritual_id: string;
  date: string;
}

interface NoteRow {
  id: string;
  user_id: string;
  title: string | null;
  body: string;
  pinned: boolean;
  tint: NoteTint;
  created_at: string;
  updated_at: string;
}

export interface CloudWorkspace {
  settings: Settings;
  theme: ThemePreference;
  namePromptDismissed: boolean;
  blocks: Block[];
  tasks: Task[];
  intentions: WeekIntention[];
  priorities: DailyPriority[];
  rituals: Ritual[];
  ritualLogs: RitualLogs;
  notes: Note[];
}

function mapBlock(row: BlockRow): Block {
  return {
    id: row.id,
    date: row.date,
    start: row.start_time,
    end: row.end_time,
    title: row.title,
    category: row.category,
    note: row.note ?? undefined,
    done: row.done,
    lookingForward: row.looking_forward || undefined,
    actualMinutes: row.actual_minutes > 0 ? row.actual_minutes : undefined,
  };
}

function mapTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    done: row.done,
    createdAt: row.created_at,
    durationMinutes: row.duration_minutes ?? undefined,
    category: row.category ?? undefined,
    important: row.important || undefined,
  };
}

function mapIntention(row: IntentionRow): WeekIntention {
  return {
    id: row.id,
    isoWeek: row.iso_week,
    text: row.text,
    done: row.done,
  };
}

function mapPriority(row: PriorityRow): DailyPriority {
  return {
    id: row.id,
    date: row.date,
    title: row.title,
    done: row.done,
    durationMinutes: row.duration_minutes ?? undefined,
    category: row.category ?? undefined,
    linkedBlockId: row.linked_block_id ?? undefined,
  };
}

function mapNote(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title ?? undefined,
    body: row.body,
    pinned: row.pinned || undefined,
    tint: row.tint,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchCloudWorkspace(
  userId: string,
): Promise<CloudWorkspace> {
  if (!supabase) throw new Error('Supabase is not configured');

  const [
    profileRes,
    blocksRes,
    tasksRes,
    intentionsRes,
    prioritiesRes,
    ritualsRes,
    logsRes,
    notesRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('blocks').select('*').eq('user_id', userId),
    supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase.from('week_intentions').select('*').eq('user_id', userId),
    supabase.from('daily_priorities').select('*').eq('user_id', userId),
    supabase.from('rituals').select('*').eq('user_id', userId),
    supabase.from('ritual_logs').select('*').eq('user_id', userId),
    supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .order('pinned', { ascending: false })
      .order('updated_at', { ascending: false }),
  ]);

  const errors = [
    profileRes.error,
    blocksRes.error,
    tasksRes.error,
    intentionsRes.error,
    prioritiesRes.error,
    ritualsRes.error,
    logsRes.error,
    notesRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(errors[0]!.message);
  }

  let profile = profileRes.data as ProfileRow | null;
  if (!profile) {
    const { data, error } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        name: '',
        day_start: DEFAULT_SETTINGS.dayStart,
        day_end: DEFAULT_SETTINGS.dayEnd,
        chime: DEFAULT_SETTINGS.chime,
        theme: 'system',
        name_prompt_dismissed: false,
      })
      .select('*')
      .single();
    if (!error && data) {
      profile = data as ProfileRow;
    }
  }

  let ritualRows = (ritualsRes.data ?? []) as RitualRow[];
  if (ritualRows.length === 0) {
    const seedRituals = DEFAULT_RITUALS.map((r) => ({
      user_id: userId,
      label: r.label,
      icon: r.icon,
    }));
    const { data, error } = await supabase
      .from('rituals')
      .insert(seedRituals)
      .select('*');
    if (!error && data) {
      ritualRows = data as RitualRow[];
    }
  }

  const ritualLogs: RitualLogs = {};
  for (const row of (logsRes.data ?? []) as RitualLogRow[]) {
    const list = ritualLogs[row.date] ?? [];
    if (!list.includes(row.ritual_id)) {
      list.push(row.ritual_id);
      ritualLogs[row.date] = list;
    }
  }

  return {
    settings: {
      name: profile?.name ?? DEFAULT_SETTINGS.name,
      dayStart: profile?.day_start ?? DEFAULT_SETTINGS.dayStart,
      dayEnd: profile?.day_end ?? DEFAULT_SETTINGS.dayEnd,
      chime: profile?.chime ?? DEFAULT_SETTINGS.chime,
    },
    theme: profile?.theme ?? 'system',
    namePromptDismissed: Boolean(profile?.name_prompt_dismissed),
    blocks: ((blocksRes.data ?? []) as BlockRow[]).map(mapBlock),
    tasks: ((tasksRes.data ?? []) as TaskRow[]).map(mapTask),
    intentions: ((intentionsRes.data ?? []) as IntentionRow[]).map(mapIntention),
    priorities: ((prioritiesRes.data ?? []) as PriorityRow[]).map(mapPriority),
    rituals: ritualRows.map((r) => ({ id: r.id, label: r.label, icon: r.icon })),
    ritualLogs,
    notes: ((notesRes.data ?? []) as NoteRow[]).map(mapNote),
  };
}

export async function upsertProfileRemote(
  userId: string,
  patch: Partial<{
    name: string;
    dayStart: string;
    dayEnd: string;
    chime: boolean;
    theme: ThemePreference;
    namePromptDismissed: boolean;
  }>,
): Promise<void> {
  if (!supabase) return;
  const payload: Record<string, unknown> = { id: userId };
  if (patch.name !== undefined) payload.name = patch.name;
  if (patch.dayStart !== undefined) payload.day_start = patch.dayStart;
  if (patch.dayEnd !== undefined) payload.day_end = patch.dayEnd;
  if (patch.chime !== undefined) payload.chime = patch.chime;
  if (patch.theme !== undefined) payload.theme = patch.theme;
  if (patch.namePromptDismissed !== undefined) {
    payload.name_prompt_dismissed = patch.namePromptDismissed;
  }
  const { error } = await supabase.from('profiles').upsert(payload);
  if (error) throw error;
}

export async function upsertBlockRemote(
  userId: string,
  block: Block,
): Promise<void> {
  if (!supabase || !isUuid(block.id)) return;
  const { error } = await supabase.from('blocks').upsert({
    id: block.id,
    user_id: userId,
    date: block.date,
    start_time: block.start,
    end_time: block.end,
    title: block.title,
    category: block.category,
    note: block.note ?? null,
    done: block.done,
    looking_forward: Boolean(block.lookingForward),
    actual_minutes: block.actualMinutes ?? 0,
  });
  if (error) throw error;
}

export async function upsertBlocksBatchRemote(
  userId: string,
  blocks: Block[],
): Promise<void> {
  if (!supabase) return;
  const rows = blocks
    .filter((b) => isUuid(b.id))
    .map((block) => ({
      id: block.id,
      user_id: userId,
      date: block.date,
      start_time: block.start,
      end_time: block.end,
      title: block.title,
      category: block.category,
      note: block.note ?? null,
      done: block.done,
      looking_forward: Boolean(block.lookingForward),
      actual_minutes: block.actualMinutes ?? 0,
    }));
  if (rows.length === 0) return;
  const { error } = await supabase.from('blocks').upsert(rows);
  if (error) throw error;
}

export async function deleteBlockRemote(
  userId: string,
  id: string,
): Promise<void> {
  if (!supabase || !isUuid(id)) return;
  const { error } = await supabase
    .from('blocks')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function upsertTaskRemote(
  userId: string,
  task: Task,
): Promise<void> {
  if (!supabase || !isUuid(task.id)) return;
  const { error } = await supabase.from('tasks').upsert({
    id: task.id,
    user_id: userId,
    title: task.title,
    done: task.done,
    duration_minutes: task.durationMinutes ?? null,
    category: task.category ?? null,
    important: Boolean(task.important),
    created_at: task.createdAt,
  });
  if (error) throw error;
}

export async function deleteTaskRemote(
  userId: string,
  id: string,
): Promise<void> {
  if (!supabase || !isUuid(id)) return;
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function upsertIntentionRemote(
  userId: string,
  intention: WeekIntention,
): Promise<void> {
  if (!supabase || !isUuid(intention.id)) return;
  const { error } = await supabase.from('week_intentions').upsert({
    id: intention.id,
    user_id: userId,
    iso_week: intention.isoWeek,
    text: intention.text,
    done: intention.done,
  });
  if (error) throw error;
}

export async function deleteIntentionRemote(
  userId: string,
  id: string,
): Promise<void> {
  if (!supabase || !isUuid(id)) return;
  const { error } = await supabase
    .from('week_intentions')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function upsertPriorityRemote(
  userId: string,
  priority: DailyPriority,
): Promise<void> {
  if (!supabase || !isUuid(priority.id)) return;
  const { error } = await supabase.from('daily_priorities').upsert({
    id: priority.id,
    user_id: userId,
    date: priority.date,
    title: priority.title,
    done: priority.done,
    duration_minutes: priority.durationMinutes ?? null,
    category: priority.category ?? null,
    linked_block_id:
      priority.linkedBlockId && isUuid(priority.linkedBlockId)
        ? priority.linkedBlockId
        : null,
  });
  if (error) throw error;
}

export async function deletePriorityRemote(
  userId: string,
  id: string,
): Promise<void> {
  if (!supabase || !isUuid(id)) return;
  const { error } = await supabase
    .from('daily_priorities')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function upsertRitualRemote(
  userId: string,
  ritual: Ritual,
): Promise<void> {
  if (!supabase || !isUuid(ritual.id)) return;
  const { error } = await supabase.from('rituals').upsert({
    id: ritual.id,
    user_id: userId,
    label: ritual.label,
    icon: ritual.icon,
  });
  if (error) throw error;
}

export async function deleteRitualRemote(
  userId: string,
  id: string,
): Promise<void> {
  if (!supabase || !isUuid(id)) return;
  const { error } = await supabase
    .from('rituals')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function setRitualLogRemote(
  userId: string,
  ritualId: string,
  date: string,
  completed: boolean,
): Promise<void> {
  if (!supabase || !isUuid(ritualId)) return;
  if (completed) {
    const { error } = await supabase.from('ritual_logs').upsert({
      user_id: userId,
      ritual_id: ritualId,
      date,
    });
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('ritual_logs')
      .delete()
      .eq('user_id', userId)
      .eq('ritual_id', ritualId)
      .eq('date', date);
    if (error) throw error;
  }
}

export async function upsertNoteRemote(
  userId: string,
  note: Note,
): Promise<void> {
  if (!supabase || !isUuid(note.id)) return;
  const { error } = await supabase.from('notes').upsert({
    id: note.id,
    user_id: userId,
    title: note.title ?? null,
    body: note.body,
    pinned: Boolean(note.pinned),
    tint: note.tint ?? 'neutral',
    created_at: note.createdAt,
    updated_at: note.updatedAt,
  });
  if (error) throw error;
}

export async function deleteNoteRemote(
  userId: string,
  id: string,
): Promise<void> {
  if (!supabase || !isUuid(id)) return;
  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

/**
 * Imports user-created local guest data into Supabase with valid UUIDs.
 */
export async function importLocalWorkspaceToCloud(
  userId: string,
  local: {
    blocks: Block[];
    tasks: Task[];
    intentions: WeekIntention[];
    priorities: DailyPriority[];
    notes: Note[];
    settings: Settings;
    theme: ThemePreference;
    namePromptDismissed: boolean;
  },
): Promise<void> {
  if (!supabase) return;

  const blockIdMap = new Map<string, string>();
  const mappedBlocks = local.blocks.map((b) => {
    const nextId = isUuid(b.id) ? b.id : generateUuid();
    blockIdMap.set(b.id, nextId);
    return { ...b, id: nextId };
  });

  const mappedTasks = local.tasks.map((t) => ({
    ...t,
    id: isUuid(t.id) ? t.id : generateUuid(),
  }));

  const mappedIntentions = local.intentions.map((i) => ({
    ...i,
    id: isUuid(i.id) ? i.id : generateUuid(),
  }));

  const mappedPriorities = local.priorities.map((p) => ({
    ...p,
    id: isUuid(p.id) ? p.id : generateUuid(),
    linkedBlockId: p.linkedBlockId
      ? blockIdMap.get(p.linkedBlockId) ?? p.linkedBlockId
      : undefined,
  }));

  const mappedNotes = local.notes.map((n) => ({
    ...n,
    id: isUuid(n.id) ? n.id : generateUuid(),
  }));

  await Promise.all([
    upsertProfileRemote(userId, {
      name: local.settings.name,
      dayStart: local.settings.dayStart,
      dayEnd: local.settings.dayEnd,
      chime: local.settings.chime,
      theme: local.theme,
      namePromptDismissed: local.namePromptDismissed,
    }),
    upsertBlocksBatchRemote(userId, mappedBlocks),
    mappedTasks.length > 0
      ? supabase.from('tasks').upsert(
          mappedTasks.map((t) => ({
            id: t.id,
            user_id: userId,
            title: t.title,
            done: t.done,
            duration_minutes: t.durationMinutes ?? null,
            category: t.category ?? null,
            important: Boolean(t.important),
            created_at: t.createdAt,
          })),
        )
      : Promise.resolve(),
    mappedIntentions.length > 0
      ? supabase.from('week_intentions').upsert(
          mappedIntentions.map((i) => ({
            id: i.id,
            user_id: userId,
            iso_week: i.isoWeek,
            text: i.text,
            done: i.done,
          })),
        )
      : Promise.resolve(),
    mappedPriorities.length > 0
      ? supabase.from('daily_priorities').upsert(
          mappedPriorities.map((p) => ({
            id: p.id,
            user_id: userId,
            date: p.date,
            title: p.title,
            done: p.done,
            duration_minutes: p.durationMinutes ?? null,
            category: p.category ?? null,
            linked_block_id:
              p.linkedBlockId && isUuid(p.linkedBlockId)
                ? p.linkedBlockId
                : null,
          })),
        )
      : Promise.resolve(),
    mappedNotes.length > 0
      ? supabase.from('notes').upsert(
          mappedNotes.map((n) => ({
            id: n.id,
            user_id: userId,
            title: n.title ?? null,
            body: n.body,
            pinned: Boolean(n.pinned),
            tint: n.tint ?? 'neutral',
            created_at: n.createdAt,
            updated_at: n.updatedAt,
          })),
        )
      : Promise.resolve(),
  ]);
}
