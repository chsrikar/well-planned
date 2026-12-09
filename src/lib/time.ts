import {
  format,
  getDayOfYear,
  getISOWeek,
  getISOWeekYear,
  parseISO,
  startOfWeek,
  addDays,
} from 'date-fns';
import type { Block } from '../store/types';

export interface TimeInterval {
  start: number;
  end: number;
}

export interface FreeGap {
  start: string;
  end: string;
  startMinutes: number;
  endMinutes: number;
  durationMinutes: number;
}

export type TimelineEntry =
  | { type: 'block'; block: Block; startMinutes: number; endMinutes: number }
  | { type: 'gap'; gap: FreeGap };

/**
 * Parses an 'HH:mm' string into minutes from 00:00 (0..1440).
 */
export function parseTimeToMinutes(hhmm: string): number {
  if (hhmm === '24:00') return 1440;
  const parts = hhmm.split(':');
  const h = Number(parts[0] ?? 0);
  const m = Number(parts[1] ?? 0);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return Math.max(0, Math.min(1440, h * 60 + m));
}

/**
 * Parses a block/window end time in minutes, treating '00:00' as midnight (1440)
 * when the start time is after 00:00.
 */
export function parseEndMinutes(start: string, end: string): number {
  if (end === '24:00') return 1440;
  const startMins = parseTimeToMinutes(start);
  const rawEndMins = parseTimeToMinutes(end);
  if (end === '00:00' && startMins > 0) {
    return 1440;
  }
  return rawEndMins;
}

/**
 * Formats minutes (0..1440) into 'HH:mm'. Midnight 1440 formats as '00:00'.
 */
export function formatMinutesToHHMM(minutes: number): string {
  const clamped = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function isValidTimeRange(start: string, end: string): boolean {
  const s = parseTimeToMinutes(start);
  const e = parseEndMinutes(start, end);
  return e > s;
}

export function blockToInterval(block: Pick<Block, 'start' | 'end'>): TimeInterval {
  const start = parseTimeToMinutes(block.start);
  const end = parseEndMinutes(block.start, block.end);
  return { start, end };
}

/**
 * Merges overlapping or contiguous [start, end) minute intervals.
 */
export function mergeIntervals(intervals: TimeInterval[]): TimeInterval[] {
  const valid = intervals
    .filter((iv) => iv.end > iv.start)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  if (valid.length === 0) return [];

  const merged: TimeInterval[] = [{ ...valid[0]! }];
  for (let i = 1; i < valid.length; i++) {
    const next = valid[i]!;
    const current = merged[merged.length - 1]!;
    if (next.start <= current.end) {
      current.end = Math.max(current.end, next.end);
    } else {
      merged.push({ ...next });
    }
  }
  return merged;
}

/**
 * Total planned minutes for a day's blocks (overlapping blocks are merged so time isn't double-counted).
 */
export function plannedMinutes(blocks: Block[]): number {
  const merged = mergeIntervals(blocks.map(blockToInterval));
  return merged.reduce((sum, iv) => sum + (iv.end - iv.start), 0);
}

/**
 * Total completed minutes for a day's done blocks.
 */
export function doneMinutes(blocks: Block[]): number {
  return plannedMinutes(blocks.filter((b) => b.done));
}

/**
 * Computes free gaps between dayStart and dayEnd not covered by blocks.
 */
export function freeGaps(
  blocks: Block[],
  dayStart: string,
  dayEnd: string,
): FreeGap[] {
  const winStart = parseTimeToMinutes(dayStart);
  const winEnd = parseEndMinutes(dayStart, dayEnd);
  if (winEnd <= winStart) return [];

  const clipped: TimeInterval[] = blocks
    .map(blockToInterval)
    .map((iv) => ({
      start: Math.max(winStart, iv.start),
      end: Math.min(winEnd, iv.end),
    }))
    .filter((iv) => iv.end > iv.start);

  const merged = mergeIntervals(clipped);
  const gaps: FreeGap[] = [];
  let cursor = winStart;

  for (const iv of merged) {
    if (iv.start > cursor) {
      gaps.push({
        start: formatMinutesToHHMM(cursor),
        end: formatMinutesToHHMM(iv.start),
        startMinutes: cursor,
        endMinutes: iv.start,
        durationMinutes: iv.start - cursor,
      });
    }
    cursor = Math.max(cursor, iv.end);
  }

  if (cursor < winEnd) {
    gaps.push({
      start: formatMinutesToHHMM(cursor),
      end: formatMinutesToHHMM(winEnd),
      startMinutes: cursor,
      endMinutes: winEnd,
      durationMinutes: winEnd - cursor,
    });
  }

  return gaps;
}

export function freeMinutes(
  blocks: Block[],
  dayStart: string,
  dayEnd: string,
): number {
  return freeGaps(blocks, dayStart, dayEnd).reduce(
    (sum, g) => sum + g.durationMinutes,
    0,
  );
}

/**
 * Finds the active block at `nowMinutes` (minutes since midnight).
 * If multiple blocks overlap, prefers an incomplete block first, then earliest start.
 */
export function currentBlock(blocks: Block[], nowMinutes: number): Block | null {
  const active = blocks
    .filter((b) => {
      const iv = blockToInterval(b);
      return iv.end > iv.start && iv.start <= nowMinutes && nowMinutes < iv.end;
    })
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      const aIv = blockToInterval(a);
      const bIv = blockToInterval(b);
      return aIv.start - bIv.start || aIv.end - bIv.end;
    });

  return active[0] ?? null;
}

/**
 * Finds the next upcoming block starting strictly after `nowMinutes`.
 */
export function nextBlock(blocks: Block[], nowMinutes: number): Block | null {
  const upcoming = blocks
    .filter((b) => {
      const iv = blockToInterval(b);
      return iv.end > iv.start && iv.start > nowMinutes;
    })
    .sort((a, b) => {
      const aIv = blockToInterval(a);
      const bIv = blockToInterval(b);
      return aIv.start - bIv.start || aIv.end - bIv.end;
    });

  return upcoming[0] ?? null;
}

/**
 * Returns existing blocks on the same day that overlap with the candidate range.
 */
export function findOverlappingBlocks(
  candidate: { id?: string; start: string; end: string },
  existingBlocks: Block[],
): Block[] {
  const cIv = blockToInterval(candidate);
  if (cIv.end <= cIv.start) return [];

  return existingBlocks.filter((b) => {
    if (candidate.id && b.id === candidate.id) return false;
    const bIv = blockToInterval(b);
    return bIv.start < cIv.end && cIv.start < bIv.end;
  });
}

/**
 * Builds a sorted list of blocks interleaved with free gaps within [dayStart, dayEnd].
 */
export function buildTimelineEntries(
  blocks: Block[],
  dayStart: string,
  dayEnd: string,
): TimelineEntry[] {
  const sorted = [...blocks].sort((a, b) => {
    const aIv = blockToInterval(a);
    const bIv = blockToInterval(b);
    return aIv.start - bIv.start || aIv.end - bIv.end;
  });

  const winStart = parseTimeToMinutes(dayStart);
  const winEnd = parseEndMinutes(dayStart, dayEnd);
  const entries: TimelineEntry[] = [];

  if (sorted.length === 0) {
    if (winEnd > winStart) {
      entries.push({
        type: 'gap',
        gap: {
          start: formatMinutesToHHMM(winStart),
          end: formatMinutesToHHMM(winEnd),
          startMinutes: winStart,
          endMinutes: winEnd,
          durationMinutes: winEnd - winStart,
        },
      });
    }
    return entries;
  }

  let cursor = winStart;

  for (const block of sorted) {
    const iv = blockToInterval(block);
    const gapStart = Math.max(cursor, winStart);
    const gapEnd = Math.min(iv.start, winEnd);
    if (gapEnd > gapStart) {
      entries.push({
        type: 'gap',
        gap: {
          start: formatMinutesToHHMM(gapStart),
          end: formatMinutesToHHMM(gapEnd),
          startMinutes: gapStart,
          endMinutes: gapEnd,
          durationMinutes: gapEnd - gapStart,
        },
      });
    }

    entries.push({
      type: 'block',
      block,
      startMinutes: iv.start,
      endMinutes: iv.end,
    });

    cursor = Math.max(cursor, iv.end);
  }

  if (cursor < winEnd) {
    const tailStart = Math.max(cursor, winStart);
    if (winEnd > tailStart) {
      entries.push({
        type: 'gap',
        gap: {
          start: formatMinutesToHHMM(tailStart),
          end: formatMinutesToHHMM(winEnd),
          startMinutes: tailStart,
          endMinutes: winEnd,
          durationMinutes: winEnd - tailStart,
        },
      });
    }
  }

  return entries;
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatHoursStat(minutes: number): string {
  const safe = Math.max(0, minutes);
  const hours = safe / 60;
  if (Number.isInteger(hours)) return `${hours}h`;
  return `${hours.toFixed(1)}h`;
}

export function getTodayDateStr(now: Date = new Date()): string {
  return format(now, 'yyyy-MM-dd');
}

export function getNowMinutes(now: Date = new Date()): number {
  return now.getHours() * 60 + now.getMinutes();
}

export function getIsoWeekKey(dateStr: string): string {
  const date = parseISO(dateStr);
  const weekYear = getISOWeekYear(date);
  const weekNum = getISOWeek(date);
  return `${weekYear}-W${String(weekNum).padStart(2, '0')}`;
}

export function getWeekDays(anchorDateStr: string): string[] {
  const anchor = parseISO(anchorDateStr);
  const monday = startOfWeek(anchor, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => format(addDays(monday, i), 'yyyy-MM-dd'));
}

export function getDayIndex(dateStr: string): number {
  return getDayOfYear(parseISO(dateStr));
}

export type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export function getDayPeriod(hour: number): DayPeriod {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function getGreetingWord(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}
