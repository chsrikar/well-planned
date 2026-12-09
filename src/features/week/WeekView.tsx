import { useState, type FormEvent } from 'react';
import { addDays, format, getISOWeek, parseISO } from 'date-fns';
import {
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Flower2,
  Heart,
  Plus,
  Sparkles,
  Users,
  Wand2,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_META } from '../../lib/copy';
import { buildPlannedBlocksForWeek } from '../../lib/planner';
import {
  blockToInterval,
  buildTimelineEntries,
  doneMinutes,
  formatDuration,
  formatHoursStat,
  formatMinutesToHHMM,
  freeGaps,
  getNowMinutes,
  getTodayDateStr,
  getWeekDays,
  parseEndMinutes,
  parseTimeToMinutes,
  plannedMinutes,
} from '../../lib/time';
import type { Block, Category, Task } from '../../store/types';
import { useBurrowStore } from '../../store/useBurrowStore';

interface WeekViewProps {
  now: Date;
  onOpenAddForDate: (
    date: string,
    prefill?: { start?: string; end?: string; title?: string; category?: Category },
  ) => void;
  onOpenEditBlock: (block: Block) => void;
}

const WEEKLY_CATEGORY_TARGETS_HOURS: Record<Category, number> = {
  focus: 20,
  meeting: 6,
  personal: 6,
  health: 4,
  break: 4,
};

const CATEGORY_ICON: Record<Category, typeof Briefcase> = {
  focus: Briefcase,
  meeting: Users,
  personal: Sparkles,
  health: Heart,
  break: Coffee,
};

const HOUR_HEIGHT = 56; // px per 60 minutes

function formatGapCompact(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} m`;
  const hrs = minutes / 60;
  return Number.isInteger(hrs) ? `${hrs} h` : `${hrs.toFixed(1)} h`;
}

export function WeekView({
  now,
  onOpenAddForDate,
  onOpenEditBlock,
}: WeekViewProps) {
  const blocks = useBurrowStore((s) => s.blocks);
  const tasks = useBurrowStore((s) => s.tasks);
  const settings = useBurrowStore((s) => s.settings);
  const selectedDate = useBurrowStore((s) => s.selectedDate);
  const setSelectedDate = useBurrowStore((s) => s.setSelectedDate);
  const setActiveTab = useBurrowStore((s) => s.setActiveTab);
  const addTask = useBurrowStore((s) => s.addTask);
  const addBlock = useBurrowStore((s) => s.addBlock);
  const addBlocksBatch = useBurrowStore((s) => s.addBlocksBatch);
  const toggleBlockDone = useBurrowStore((s) => s.toggleBlockDone);

  const [taskDraft, setTaskDraft] = useState('');
  const [activeCategory, setActiveCategory] = useState<Category | 'all'>('all');
  const [dragTask, setDragTask] = useState<Task | null>(null);
  const [planNotice, setPlanNotice] = useState<string | null>(null);

  const todayStr = getTodayDateStr(now);
  const nowMins = getNowMinutes(now);
  const weekDays = getWeekDays(selectedDate);
  const weekNum = getISOWeek(parseISO(weekDays[0]!));
  const weekStartLabel = format(parseISO(weekDays[0]!), 'MMM d');
  const weekEndLabel = format(parseISO(weekDays[6]!), 'd, yyyy');

  const weekBlocks = blocks.filter((b) => weekDays.includes(b.date));
  const totalWeekPlanned = weekDays.reduce(
    (sum, d) => sum + plannedMinutes(weekBlocks.filter((b) => b.date === d)),
    0,
  );

  // Compute grid hour bounds so every block + [dayStart, dayEnd] fits cleanly
  const winStartMins = parseTimeToMinutes(settings.dayStart);
  const winEndMins = parseEndMinutes(settings.dayStart, settings.dayEnd);
  const earliestBlockHour = weekBlocks.reduce((minH, b) => {
    const h = Math.floor(parseTimeToMinutes(b.start) / 60);
    return Math.min(minH, h);
  }, 6);
  const latestBlockHour = weekBlocks.reduce((maxH, b) => {
    const h = Math.ceil(parseEndMinutes(b.start, b.end) / 60);
    return Math.max(maxH, h);
  }, 19);

  const gridStartHour = Math.min(earliestBlockHour, Math.floor(winStartMins / 60), 6);
  const gridEndHour = Math.min(
    24,
    Math.max(latestBlockHour, Math.ceil(winEndMins / 60), 20),
  );
  const gridStartMins = gridStartHour * 60;
  const totalHours = Math.max(8, gridEndHour - gridStartHour);
  const gridHeightPx = totalHours * HOUR_HEIGHT;
  const hoursList = Array.from(
    { length: totalHours + 1 },
    (_, i) => gridStartHour + i,
  );

  const openTasks = tasks.filter((t) => !t.done);

  const shiftWeek = (days: number) => {
    const next = format(addDays(parseISO(selectedDate), days), 'yyyy-MM-dd');
    setSelectedDate(next);
  };

  const handleSelectDay = (dateStr: string) => {
    setSelectedDate(dateStr);
    setActiveTab('today');
  };

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    if (!taskDraft.trim()) return;
    addTask(taskDraft);
    setTaskDraft('');
  };

  const handlePlanWeek = () => {
    const additions = buildPlannedBlocksForWeek(
      tasks,
      blocks,
      weekDays,
      settings.dayStart,
      settings.dayEnd,
    );
    if (additions.length === 0) {
      setPlanNotice('All open tasks are already scheduled or no gaps fit.');
    } else {
      addBlocksBatch(additions);
      setPlanNotice(
        `Scheduled ${additions.length} ${
          additions.length === 1 ? 'task' : 'tasks'
        } across the week.`,
      );
    }
    window.setTimeout(() => setPlanNotice(null), 3500);
  };

  const handleDropTaskInGap = (
    dateStr: string,
    gapStart: string,
    gapStartMins: number,
    gapEndMins: number,
  ) => {
    if (!dragTask) return;
    const dur = Math.min(
      dragTask.durationMinutes ?? 30,
      Math.max(15, gapEndMins - gapStartMins),
    );
    addBlock({
      date: dateStr,
      start: gapStart,
      end: formatMinutesToHHMM(gapStartMins + dur),
      title: dragTask.title,
      category: dragTask.category ?? 'focus',
      done: false,
    });
    setDragTask(null);
  };

  const minsToTopPx = (mins: number) => ((mins - gridStartMins) / 60) * HOUR_HEIGHT;
  const minsToHeightPx = (durMins: number) => (durMins / 60) * HOUR_HEIGHT;

  return (
    <section aria-label="Week overview" className="space-y-4">
      {/* Week Header */}
      <div className="burrow-card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div>
          <p className="text-xs font-medium text-text-secondary">
            Week {weekNum} · {formatHoursStat(totalWeekPlanned)} planned
          </p>
          <h1 className="font-serif text-2xl font-medium text-text-primary">
            {weekStartLabel} – {weekEndLabel}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-inner border border-border bg-bg p-0.5">
            <button
              type="button"
              onClick={() => shiftWeek(-7)}
              aria-label="Previous week"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-muted hover:text-text-primary"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(todayStr)}
              className="rounded-lg px-3 py-1 text-xs font-medium text-text-primary hover:bg-surface-muted"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftWeek(7)}
              aria-label="Next week"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-muted hover:text-text-primary"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handlePlanWeek}
            className="burrow-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium"
          >
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            Plan my week
          </button>
        </div>
      </div>

      {planNotice && (
        <p role="status" className="px-1 text-xs font-medium text-text-secondary">
          {planNotice}
        </p>
      )}

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* Left Sidebar: Tasks drawer + Time by category (below calendar on mobile, left sidebar on lg) */}
        <aside className="order-2 flex w-full shrink-0 flex-col gap-5 lg:order-1 lg:w-64">
          <div className="burrow-card p-4">
            <div className="mb-2.5 flex items-baseline justify-between">
              <h2 className="font-serif text-base font-medium text-text-primary">
                Tasks
              </h2>
              <span className="text-xs text-text-secondary">
                {openTasks.length} open
              </span>
            </div>

            <form onSubmit={handleAddTask} className="mb-2 flex gap-1.5">
              <label htmlFor="week-task-input" className="sr-only">
                Add task with optional duration and category tag
              </label>
              <input
                id="week-task-input"
                type="text"
                value={taskDraft}
                onChange={(e) => setTaskDraft(e.target.value)}
                placeholder="New task... 45m #Focus"
                className="min-w-0 flex-1 rounded-inner border border-border bg-bg px-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary/60"
              />
              <button
                type="submit"
                disabled={!taskDraft.trim()}
                aria-label="Add task"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-inner border border-border bg-surface-solid text-text-secondary hover:border-[var(--accent-primary)] hover:text-text-primary disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>

            <p className="mb-2.5 text-[11px] text-text-secondary">
              Drag into a free slot, or click a slot to schedule
            </p>

            <ul className="max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
              {openTasks.length === 0 ? (
                <li className="rounded-inner bg-surface-muted/60 px-3 py-3 text-center text-xs text-text-secondary">
                  No open tasks.
                </li>
              ) : (
                openTasks.slice(0, 8).map((task) => {
                  const meta = task.category
                    ? CATEGORY_META[task.category]
                    : null;
                  return (
                    <li
                      key={task.id}
                      draggable
                      onDragStart={() => setDragTask(task)}
                      onDragEnd={() => setDragTask(null)}
                      className="cursor-grab rounded-inner border border-border bg-surface-solid/85 px-3 py-2 text-xs transition-colors hover:border-[var(--accent-primary)] active:cursor-grabbing"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-text-primary">
                          {task.title}
                        </span>
                        {task.important && (
                          <span
                            className="rounded px-1 text-[10px] font-bold"
                            style={{
                              backgroundColor: 'var(--highlight-soft)',
                              color: 'var(--cat-personal-text)',
                            }}
                          >
                            !
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-text-secondary">
                        <span>{task.durationMinutes ?? 30} min</span>
                        {meta && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: meta.dotVar }}
                            />
                            <span>{meta.label}</span>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })
              )}
            </ul>
          </div>

          <div className="burrow-card p-4">
            <h2 className="mb-3 font-serif text-base font-medium text-text-primary">
              Time by <span className="font-semibold">category</span>
            </h2>
            <ul className="space-y-2.5">
              {CATEGORIES.map((cat) => {
                const meta = CATEGORY_META[cat];
                const mins = plannedMinutes(
                  weekBlocks.filter((b) => b.category === cat),
                );
                const targetHrs = WEEKLY_CATEGORY_TARGETS_HOURS[cat];
                const pct = Math.min(
                  100,
                  Math.round((mins / (targetHrs * 60)) * 100),
                );
                return (
                  <li key={cat} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-text-primary">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: meta.dotVar }}
                        />
                        {meta.label}
                      </span>
                      <span className="tabular-nums text-text-secondary">
                        {formatHoursStat(mins)} / {targetHrs}h
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: meta.dotVar,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* Main Proportional Time-Grid Calendar (first on mobile) */}
        <div className="order-1 min-w-0 flex-1 space-y-3 lg:order-2">
          {/* Category Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-text-secondary">
              Categories
            </span>
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                activeCategory === 'all'
                  ? 'border-transparent bg-surface-solid text-text-primary shadow-sm'
                  : 'border-border bg-bg text-text-secondary hover:text-text-primary'
              }`}
            >
              All
            </button>
            {CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat];
              const active = activeCategory === cat;
              const Icon = CATEGORY_ICON[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-transparent shadow-sm'
                      : 'border-border bg-bg text-text-secondary hover:text-text-primary'
                  }`}
                  style={
                    active
                      ? { backgroundColor: meta.bgVar, color: meta.textVar }
                      : undefined
                  }
                >
                  <Icon
                    className="h-3 w-3"
                    style={{ color: meta.dotVar }}
                    aria-hidden="true"
                  />
                  {meta.label}
                </button>
              );
            })}
          </div>

          {/* Mobile (< 768px): 7-day pill switcher + single-day schedule */}
          <div className="burrow-card space-y-3 p-3.5 md:hidden">
            <div className="grid grid-cols-7 gap-1" role="tablist" aria-label="Select day of week">
              {weekDays.map((dateStr) => {
                const dayDate = parseISO(dateStr);
                const rawDayBlocks = weekBlocks.filter((b) => b.date === dateStr);
                const planned = plannedMinutes(rawDayBlocks);
                const done = doneMinutes(rawDayBlocks);
                const pct =
                  planned > 0
                    ? Math.min(100, Math.round((done / planned) * 100))
                    : 0;
                const isToday = dateStr === todayStr;
                const isSelected = dateStr === selectedDate;

                return (
                  <button
                    key={`mob-${dateStr}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedDate(dateStr)}
                    className={`flex flex-col items-center rounded-inner py-1.5 text-center transition-colors ${
                      isSelected ? 'bg-surface-muted' : 'hover:bg-surface-muted/50'
                    }`}
                  >
                    <span className="text-[10px] font-medium text-text-secondary">
                      {format(dayDate, 'EEEEE')}
                    </span>
                    <span
                      className={`mt-1 flex h-7 w-7 items-center justify-center rounded-lg font-serif text-sm font-semibold ${
                        isToday ? 'text-white' : 'text-text-primary'
                      }`}
                      style={
                        isToday
                          ? { backgroundColor: 'var(--accent-primary-btn)' }
                          : undefined
                      }
                    >
                      {format(dayDate, 'd')}
                    </span>
                    <div className="mt-1 h-[2.5px] w-7 overflow-hidden rounded-full bg-border">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: 'var(--accent-primary)',
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {(() => {
              const activeDay = weekDays.includes(selectedDate)
                ? selectedDate
                : weekDays[0]!;
              const rawDayBlocks = weekBlocks.filter((b) => b.date === activeDay);
              const visibleDayBlocks =
                activeCategory === 'all'
                  ? rawDayBlocks
                  : rawDayBlocks.filter((b) => b.category === activeCategory);
              const entries = buildTimelineEntries(
                visibleDayBlocks,
                settings.dayStart,
                settings.dayEnd,
              );

              return (
                <div className="space-y-2 border-t border-border/70 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-text-primary">
                      {format(parseISO(activeDay), 'EEEE, MMM d')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectDay(activeDay)}
                      className="text-xs font-medium hover:underline"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      Open day →
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {entries.map((entry) => {
                      if (entry.type === 'gap') {
                        const { gap } = entry;
                        if (gap.durationMinutes < 20) return null;
                        return (
                          <button
                            key={`mobgap-${activeDay}-${gap.start}`}
                            type="button"
                            onClick={() =>
                              onOpenAddForDate(activeDay, {
                                start: gap.start,
                                end: gap.end,
                              })
                            }
                            className="flex w-full items-center justify-between rounded-inner border border-dashed border-border px-3 py-2 text-xs text-text-secondary hover:border-[var(--accent-primary)] hover:text-text-primary"
                          >
                            <span>
                              {gap.start} · Free · {formatDuration(gap.durationMinutes)}
                            </span>
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        );
                      }

                      const { block } = entry;
                      const meta = CATEGORY_META[block.category];
                      const Icon = CATEGORY_ICON[block.category] ?? Flower2;

                      return (
                        <div
                          key={`mobblk-${block.id}`}
                          className="overflow-hidden rounded-inner border border-border/70 bg-surface-solid/85"
                          style={{ backgroundColor: meta.bgVar }}
                        >
                          <div
                            className="h-[3px] w-full"
                            style={{ backgroundColor: meta.dotVar }}
                          />
                          <div className="flex items-center justify-between gap-2 px-3 py-2">
                            <button
                              type="button"
                              onClick={() => onOpenEditBlock(block)}
                              className="flex min-w-0 flex-1 items-center gap-2 text-left"
                            >
                              <Icon
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: meta.dotVar }}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <p
                                  className={`truncate text-xs font-semibold text-text-primary ${
                                    block.done ? 'line-through opacity-60' : ''
                                  }`}
                                >
                                  {block.title}
                                </p>
                                <p className="text-[11px] tabular-nums text-text-secondary">
                                  {block.start} – {block.end}
                                </p>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleBlockDone(block.id)}
                              aria-label={`Toggle ${block.title}`}
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-border bg-surface-solid"
                            >
                              {block.done && (
                                <Check
                                  className="h-3 w-3"
                                  style={{ color: meta.dotVar }}
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="burrow-card hidden overflow-x-auto p-3 sm:p-4 md:block">
            <div className="min-w-[820px]">
              {/* Sticky Day Headers */}
              <div className="grid grid-cols-[50px_repeat(7,minmax(0,1fr))] border-b border-border pb-2.5">
                <div aria-hidden="true" />
                {weekDays.map((dateStr) => {
                  const dayDate = parseISO(dateStr);
                  const rawDayBlocks = weekBlocks.filter((b) => b.date === dateStr);
                  const planned = plannedMinutes(rawDayBlocks);
                  const done = doneMinutes(rawDayBlocks);
                  const pct =
                    planned > 0
                      ? Math.min(100, Math.round((done / planned) * 100))
                      : 0;
                  const isToday = dateStr === todayStr;

                  return (
                    <button
                      key={`hdr-${dateStr}`}
                      type="button"
                      onClick={() => handleSelectDay(dateStr)}
                      className="group flex flex-col items-center px-2 py-1 text-center transition-opacity hover:opacity-85"
                    >
                      <span
                        className={`text-[11px] font-medium ${
                          isToday ? 'text-text-primary' : 'text-text-secondary'
                        }`}
                      >
                        {format(dayDate, 'EEE')}
                      </span>
                      <span
                        className={`mt-1 flex h-8 w-8 items-center justify-center rounded-[10px] font-serif text-base font-semibold transition-colors ${
                          isToday
                            ? 'text-white shadow-sm'
                            : 'text-text-primary group-hover:bg-surface-muted'
                        }`}
                        style={
                          isToday
                            ? { backgroundColor: 'var(--accent-primary-btn)' }
                            : undefined
                        }
                      >
                        {format(dayDate, 'd')}
                      </span>
                      <div className="mt-2 h-[3px] w-16 overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: 'var(--accent-primary)',
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Time Axis + 7 Proportional Day Columns */}
              <div
                className="relative grid grid-cols-[50px_repeat(7,minmax(0,1fr))]"
                style={{ height: `${gridHeightPx}px` }}
              >
                {/* Hour Gridlines spanning across all 7 columns */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 left-[50px]"
                >
                  {hoursList.slice(0, -1).map((hr, idx) => (
                    <div
                      key={`line-${hr}`}
                      className="absolute inset-x-0 border-t border-border/55"
                      style={{ top: `${idx * HOUR_HEIGHT}px` }}
                    />
                  ))}
                </div>

                {/* Left Time Labels */}
                <div className="relative select-none pr-2">
                  {hoursList.slice(0, -1).map((hr, idx) => (
                    <span
                      key={`lbl-${hr}`}
                      className="absolute right-2 -translate-y-1/2 text-[10px] font-medium tabular-nums text-text-secondary"
                      style={{ top: `${idx * HOUR_HEIGHT}px` }}
                    >
                      {`${String(hr).padStart(2, '0')}:00`}
                    </span>
                  ))}
                </div>

                {/* 7 Day Columns */}
                {weekDays.map((dateStr) => {
                  const rawDayBlocks = weekBlocks.filter((b) => b.date === dateStr);
                  const visibleDayBlocks =
                    activeCategory === 'all'
                      ? rawDayBlocks
                      : rawDayBlocks.filter((b) => b.category === activeCategory);

                  // Free gaps are always calculated against all blocks on that day
                  const gaps = freeGaps(
                    rawDayBlocks,
                    settings.dayStart,
                    settings.dayEnd,
                  );

                  const isToday = dateStr === todayStr;
                  const isPastDay = dateStr < todayStr;
                  const showNowLine =
                    isToday &&
                    nowMins >= gridStartMins &&
                    nowMins <= gridEndHour * 60;

                  return (
                    <div
                      key={`col-${dateStr}`}
                      className="relative border-l border-border/55"
                      style={
                        isToday
                          ? { backgroundColor: 'rgba(94, 140, 106, 0.06)' }
                          : undefined
                      }
                    >
                      {/* Proportional Free Gaps */}
                      {gaps.map((gap) => {
                        if (gap.durationMinutes < 20) return null;
                        const top = minsToTopPx(gap.startMinutes) + 2;
                        const height = Math.max(
                          22,
                          minsToHeightPx(gap.durationMinutes) - 4,
                        );

                        return (
                          <button
                            key={`gap-${dateStr}-${gap.start}`}
                            type="button"
                            onClick={() =>
                              onOpenAddForDate(dateStr, {
                                start: gap.start,
                                end: gap.end,
                              })
                            }
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() =>
                              handleDropTaskInGap(
                                dateStr,
                                gap.start,
                                gap.startMinutes,
                                gap.endMinutes,
                              )
                            }
                            style={{ top: `${top}px`, height: `${height}px` }}
                            className={`absolute inset-x-1 rounded-[10px] border border-dashed px-2 py-1.5 text-left transition-colors hover:border-[var(--accent-primary)] hover:bg-surface-solid/60 ${
                              dragTask
                                ? 'border-[var(--accent-primary)] bg-surface-muted/70'
                                : 'border-border/90 bg-transparent'
                            } ${isPastDay ? 'opacity-65' : ''}`}
                          >
                            <span className="block truncate text-[10px] font-medium text-text-secondary">
                              Free · {formatGapCompact(gap.durationMinutes)}
                            </span>
                          </button>
                        );
                      })}

                      {/* Proportional Blocks with Colored Top Bar */}
                      {visibleDayBlocks.map((block) => {
                        const iv = blockToInterval(block);
                        const duration = Math.max(20, iv.end - iv.start);
                        const top = minsToTopPx(iv.start) + 2;
                        const height = Math.max(
                          26,
                          minsToHeightPx(duration) - 4,
                        );
                        const meta = CATEGORY_META[block.category];
                        const Icon = CATEGORY_ICON[block.category] ?? Flower2;
                        const isPastBlock =
                          isPastDay || (isToday && iv.end <= nowMins);
                        const compact = height < 44;

                        return (
                          <div
                            key={block.id}
                            style={{
                              top: `${top}px`,
                              height: `${height}px`,
                              backgroundColor: meta.bgVar,
                            }}
                            className={`group absolute inset-x-1 overflow-hidden rounded-[10px] border border-border/70 bg-surface-solid/80 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-opacity hover:z-10 hover:border-[var(--accent-primary)] ${
                              isPastBlock ? 'opacity-65' : ''
                            }`}
                          >
                            {/* Top colored bar */}
                            <div
                              aria-hidden="true"
                              className="h-[3.5px] w-full"
                              style={{ backgroundColor: meta.dotVar }}
                            />

                            <div className="flex h-[calc(100%-3.5px)] flex-col justify-start px-2 py-1">
                              <div className="flex items-start justify-between gap-1">
                                <button
                                  type="button"
                                  onClick={() => onOpenEditBlock(block)}
                                  className="flex min-w-0 flex-1 items-center gap-1 text-left"
                                >
                                  <Icon
                                    className="h-3 w-3 shrink-0"
                                    style={{ color: meta.dotVar }}
                                    aria-hidden="true"
                                  />
                                  <span
                                    className={`truncate text-[11px] font-semibold text-text-primary ${
                                      block.done ? 'line-through opacity-65' : ''
                                    }`}
                                  >
                                    {block.title}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => toggleBlockDone(block.id)}
                                  aria-label={`Mark ${block.title} ${
                                    block.done ? 'not done' : 'done'
                                  }`}
                                  className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition-opacity ${
                                    block.done
                                      ? 'border-transparent text-white opacity-100'
                                      : 'border-border bg-surface-solid opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                                  }`}
                                  style={
                                    block.done
                                      ? { backgroundColor: meta.dotVar }
                                      : undefined
                                  }
                                >
                                  {block.done && (
                                    <Check className="h-2.5 w-2.5" aria-hidden="true" />
                                  )}
                                </button>
                              </div>

                              {!compact && (
                                <span className="mt-0.5 truncate text-[10px] tabular-nums text-text-secondary">
                                  {block.start} - {block.end}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Current Time Indicator Line on Today */}
                      {showNowLine && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                          style={{
                            top: `${minsToTopPx(nowMins)}px`,
                            transform: 'translateY(-50%)',
                          }}
                        >
                          <span
                            className="-ml-1 h-2 w-2 rounded-full"
                            style={{ backgroundColor: 'var(--cat-health)' }}
                          />
                          <div
                            className="h-[1.5px] flex-1"
                            style={{ backgroundColor: 'var(--cat-health)' }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
