import type { Block, Task } from '../store/types';
import { formatMinutesToHHMM, freeGaps, type FreeGap } from './time';

export interface SuggestedTaskFit {
  task: Task;
  gap: FreeGap;
  duration: number;
}

/**
 * Finds open tasks whose duration fits cleanly into today's free gaps.
 */
export function suggestTasksForDay(
  tasks: Task[],
  dayBlocks: Block[],
  dayStart: string,
  dayEnd: string,
  minStartMinutes = 0,
): SuggestedTaskFit[] {
  const openTasks = tasks
    .filter((t) => !t.done)
    .sort((a, b) => Number(Boolean(b.important)) - Number(Boolean(a.important)));

  const gaps = freeGaps(dayBlocks, dayStart, dayEnd)
    .map((g) => {
      if (g.endMinutes <= minStartMinutes) return null;
      const startMinutes = Math.max(g.startMinutes, minStartMinutes);
      return {
        ...g,
        startMinutes,
        start: formatMinutesToHHMM(startMinutes),
        durationMinutes: g.endMinutes - startMinutes,
      };
    })
    .filter((g): g is FreeGap => g !== null && g.durationMinutes >= 15);

  const mutableGaps = gaps.map((g) => ({ ...g }));
  const suggestions: SuggestedTaskFit[] = [];

  for (const task of openTasks) {
    const duration = task.durationMinutes ?? 30;
    const gap = mutableGaps.find((g) => g.durationMinutes >= duration);
    if (!gap) continue;

    suggestions.push({
      task,
      gap: {
        start: gap.start,
        end: formatMinutesToHHMM(gap.startMinutes + duration),
        startMinutes: gap.startMinutes,
        endMinutes: gap.startMinutes + duration,
        durationMinutes: duration,
      },
      duration,
    });

    gap.startMinutes += duration + 10; // leave 10 min breathing room
    gap.start = formatMinutesToHHMM(gap.startMinutes);
    gap.durationMinutes = Math.max(0, gap.endMinutes - gap.startMinutes);
  }

  return suggestions;
}

/**
 * Generates non-overlapping blocks for open tasks on a target date.
 */
export function buildPlannedBlocksForDay(
  tasks: Task[],
  dayBlocks: Block[],
  dateStr: string,
  dayStart: string,
  dayEnd: string,
  minStartMinutes = 0,
  maxBlocks = 4,
): Omit<Block, 'id'>[] {
  const existingTitles = new Set(
    dayBlocks.map((b) => b.title.trim().toLowerCase()),
  );
  const candidates = tasks.filter(
    (t) => !t.done && !existingTitles.has(t.title.trim().toLowerCase()),
  );
  const fits = suggestTasksForDay(
    candidates,
    dayBlocks,
    dayStart,
    dayEnd,
    minStartMinutes,
  ).slice(0, maxBlocks);

  return fits.map(({ task, gap }) => ({
    date: dateStr,
    start: gap.start,
    end: gap.end,
    title: task.title,
    category: task.category ?? 'focus',
    done: false,
  }));
}

/**
 * Distributes open unscheduled tasks across the 7 days of a week.
 */
export function buildPlannedBlocksForWeek(
  tasks: Task[],
  allBlocks: Block[],
  weekDays: string[],
  dayStart: string,
  dayEnd: string,
): Omit<Block, 'id'>[] {
  const scheduledTitles = new Set(
    allBlocks
      .filter((b) => weekDays.includes(b.date))
      .map((b) => b.title.trim().toLowerCase()),
  );

  let remainingTasks = tasks.filter(
    (t) => !t.done && !scheduledTitles.has(t.title.trim().toLowerCase()),
  );

  const created: Omit<Block, 'id'>[] = [];

  for (const day of weekDays) {
    if (remainingTasks.length === 0) break;
    const dayBlocks = allBlocks.filter((b) => b.date === day);
    const additions = buildPlannedBlocksForDay(
      remainingTasks,
      dayBlocks,
      day,
      dayStart,
      dayEnd,
      0,
      2,
    );
    created.push(...additions);
    const placedTitles = new Set(additions.map((a) => a.title.toLowerCase()));
    remainingTasks = remainingTasks.filter(
      (t) => !placedTitles.has(t.title.trim().toLowerCase()),
    );
  }

  return created;
}
