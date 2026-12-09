import type {
  Block,
  DailyPriority,
  Note,
  Ritual,
  RitualLogs,
  Settings,
  Task,
  ThemePreference,
  WeekIntention,
} from '../store/types';
import type { FocusSession } from './focusMath';

export const STORAGE_KEY = 'burrow:v1';
const SYNC_CHANNEL = 'burrow:sync';

export interface PersistedState {
  version: 1;
  blocks: Block[];
  tasks: Task[];
  intentions: WeekIntention[];
  priorities?: DailyPriority[];
  rituals?: Ritual[];
  ritualLogs?: RitualLogs;
  notes?: Note[];
  settings: Settings;
  theme: ThemePreference;
  namePromptDismissed: boolean;
  focusSession?: FocusSession | null;
}

export function loadPersistedState(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'version' in parsed &&
      (parsed as { version: unknown }).version === 1
    ) {
      return parsed as PersistedState;
    }
    return null;
  } catch {
    return null;
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    broadcastSync();
  } catch {
    // Ignore quota or private mode storage errors safely
  }
}

let channelInstance: BroadcastChannel | null = null;

function getSyncChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!channelInstance) {
    try {
      channelInstance = new BroadcastChannel(SYNC_CHANNEL);
    } catch {
      return null;
    }
  }
  return channelInstance;
}

export function broadcastSync(): void {
  try {
    getSyncChannel()?.postMessage({ type: 'state-updated', ts: Date.now() });
  } catch {
    // Ignore BroadcastChannel errors
  }
}

export function subscribeCrossTabSync(onExternalUpdate: () => void): () => void {
  const ch = getSyncChannel();
  const handleChannel = () => onExternalUpdate();
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      onExternalUpdate();
    }
  };

  ch?.addEventListener('message', handleChannel);
  window.addEventListener('storage', handleStorage);

  return () => {
    ch?.removeEventListener('message', handleChannel);
    window.removeEventListener('storage', handleStorage);
  };
}
