export type Category = 'focus' | 'meeting' | 'personal' | 'health' | 'break';

export interface Block {
  id: string;
  date: string; // 'YYYY-MM-DD'
  start: string; // 'HH:mm'
  end: string; // 'HH:mm' ('00:00' when end of day represents midnight 24:00)
  title: string;
  category: Category;
  note?: string;
  done: boolean;
  lookingForward?: boolean;
  actualMinutes?: number;
}

export interface Task {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
  durationMinutes?: number;
  category?: Category;
  important?: boolean;
}

export interface WeekIntention {
  id: string;
  isoWeek: string; // e.g. '2026-W50'
  text: string;
  done: boolean;
}

export interface DailyPriority {
  id: string;
  date: string; // 'YYYY-MM-DD'
  title: string;
  done: boolean;
  durationMinutes?: number;
  category?: Category;
  linkedBlockId?: string;
}

export type RitualIcon =
  | 'activity'
  | 'phone-off'
  | 'moon'
  | 'droplets'
  | 'book'
  | 'coffee';

export interface Ritual {
  id: string;
  label: string;
  icon: RitualIcon;
}

export type RitualLogs = Record<string, string[]>; // dateStr -> completed ritual IDs

export interface Settings {
  name: string;
  dayStart: string;
  dayEnd: string;
  chime: boolean;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export type NoteTint = 'neutral' | 'sage' | 'lavender' | 'amber';

export interface Note {
  id: string;
  title?: string;
  body: string;
  pinned?: boolean;
  tint?: NoteTint;
  createdAt: string;
  updatedAt: string;
}

export type ActiveTab = 'today' | 'week' | 'tasks' | 'insights' | 'notes';
