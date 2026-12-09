import { useState, type FormEvent } from 'react';
import {
  CalendarPlus,
  Check,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_META } from '../../lib/copy';
import {
  buildPlannedBlocksForWeek,
  suggestTasksForDay,
} from '../../lib/planner';
import {
  formatHoursStat,
  freeMinutes,
  getNowMinutes,
  getTodayDateStr,
  getWeekDays,
} from '../../lib/time';
import type { Category } from '../../store/types';
import { useBurrowStore } from '../../store/useBurrowStore';

type TaskFilter = 'all' | 'open' | 'done';

interface TasksViewProps {
  now: Date;
  onScheduleTask: (
    title: string,
    opts?: { category?: Category; durationMinutes?: number },
  ) => void;
}

export function TasksView({ now, onScheduleTask }: TasksViewProps) {
  const tasks = useBurrowStore((s) => s.tasks);
  const blocks = useBurrowStore((s) => s.blocks);
  const settings = useBurrowStore((s) => s.settings);
  const selectedDate = useBurrowStore((s) => s.selectedDate);
  const addTask = useBurrowStore((s) => s.addTask);
  const addBlock = useBurrowStore((s) => s.addBlock);
  const addBlocksBatch = useBurrowStore((s) => s.addBlocksBatch);
  const toggleTaskDone = useBurrowStore((s) => s.toggleTaskDone);
  const deleteTask = useBurrowStore((s) => s.deleteTask);

  const [title, setTitle] = useState('');
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [inlineCategory, setInlineCategory] = useState<Category | null>(null);
  const [inlineDraft, setInlineDraft] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const todayStr = getTodayDateStr(now);
  const todayBlocks = blocks.filter((b) => b.date === todayStr);
  const todayFreeMins = freeMinutes(
    todayBlocks,
    settings.dayStart,
    settings.dayEnd,
  );
  const fitting = suggestTasksForDay(
    tasks,
    todayBlocks,
    settings.dayStart,
    settings.dayEnd,
    getNowMinutes(now),
  ).slice(0, 3);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask(title);
    setTitle('');
  };

  const handleInlineAdd = (e: FormEvent, category: Category) => {
    e.preventDefault();
    if (!inlineDraft.trim()) return;
    addTask(`${inlineDraft.trim()} #${category}`);
    setInlineDraft('');
    setInlineCategory(null);
  };

  const handleScheduleAllFitting = () => {
    if (fitting.length === 0) return;
    addBlocksBatch(
      fitting.map(({ task, gap }) => ({
        date: todayStr,
        start: gap.start,
        end: gap.end,
        title: task.title,
        category: task.category ?? 'focus',
        done: false,
      })),
    );
    setNotice(`Scheduled ${fitting.length} tasks onto today's timeline.`);
    window.setTimeout(() => setNotice(null), 3500);
  };

  const handleScheduleWeek = () => {
    const weekDays = getWeekDays(selectedDate);
    const additions = buildPlannedBlocksForWeek(
      tasks,
      blocks,
      weekDays,
      settings.dayStart,
      settings.dayEnd,
    );
    if (additions.length === 0) {
      setNotice('All open tasks are already scheduled or no gaps fit.');
    } else {
      addBlocksBatch(additions);
      setNotice(`Scheduled ${additions.length} tasks across this week.`);
    }
    window.setTimeout(() => setNotice(null), 3500);
  };

  const filtered = tasks.filter((t) => {
    if (filter === 'open') return !t.done;
    if (filter === 'done') return t.done;
    return true;
  });

  const openCount = tasks.filter((t) => !t.done).length;
  const doneCount = tasks.length - openCount;

  const filters: { id: TaskFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: tasks.length },
    { id: 'open', label: 'Open', count: openCount },
    { id: 'done', label: 'Done', count: doneCount },
  ];

  return (
    <section aria-label="Tasks list" className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs text-text-secondary">
            Everything that wants to get done
          </p>
          <h1 className="font-serif text-2xl font-medium text-text-primary sm:text-3xl">
            Your <strong className="font-semibold">tasks</strong>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter tasks"
            className="inline-flex rounded-inner border border-border bg-surface-solid p-1"
          >
            {filters.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-surface-muted text-text-primary'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {f.label} ({f.count})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleScheduleWeek}
            className="inline-flex items-center gap-1.5 rounded-inner border border-border bg-surface-solid px-3.5 py-2 text-xs font-medium text-text-primary transition-colors hover:border-[var(--accent-primary)]"
          >
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            Schedule this week
          </button>
        </div>
      </div>

      {/* Fitting suggestions banner */}
      {fitting.length > 0 && todayFreeMins > 0 && (
        <div className="burrow-card flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-2">
              <p className="text-xs font-semibold text-text-primary">
                Today you still have {formatHoursStat(todayFreeMins)} free.
              </p>
              <p className="text-[11px] text-text-secondary">
                These tasks fit nicely:
              </p>
            </div>

            {fitting.map(({ task, gap, duration }) => {
              const meta = CATEGORY_META[task.category ?? 'focus'];
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    addBlock({
                      date: todayStr,
                      start: gap.start,
                      end: gap.end,
                      title: task.title,
                      category: task.category ?? 'focus',
                      done: false,
                    });
                    setNotice(`Scheduled "${task.title}" at ${gap.start}.`);
                    window.setTimeout(() => setNotice(null), 3000);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: meta.bgVar,
                    color: meta.textVar,
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: meta.dotVar }}
                  />
                  <span>{task.title}</span>
                  <span className="opacity-75">· {duration}m</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleScheduleAllFitting}
            className="burrow-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Schedule all
          </button>
        </div>
      )}

      {notice && (
        <p role="status" className="text-xs font-medium text-text-secondary">
          {notice}
        </p>
      )}

      {/* Smart task input */}
      <div className="burrow-card p-4 sm:p-5">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <label htmlFor="new-task-input" className="sr-only">
            New task with optional duration, category tag, and priority
          </label>
          <input
            id="new-task-input"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="New task, e.g. write proposal 90m #Focus !"
            className="min-w-0 flex-1 rounded-inner border border-border bg-bg px-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary/60"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            className="burrow-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium disabled:opacity-45"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add
          </button>
        </form>
        <p className="mt-2 text-[11px] text-text-secondary">
          Duration with <code className="font-medium">30m</code> or{' '}
          <code className="font-medium">1.5h</code> · category with{' '}
          <code className="font-medium">#Focus</code>{' '}
          <code className="font-medium">#Health</code> · important with{' '}
          <code className="font-medium">!</code>
        </p>
      </div>

      {/* Category Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((cat) => {
          const meta = CATEGORY_META[cat];
          const catTasks = filtered.filter(
            (t) => (t.category ?? 'personal') === cat,
          );
          const isAddingHere = inlineCategory === cat;

          return (
            <div
              key={cat}
              className="burrow-card flex flex-col justify-between p-4"
              style={{ backgroundColor: meta.bgVar }}
            >
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: meta.dotVar }}
                    />
                    {meta.label}
                  </h2>
                  <span className="text-xs tabular-nums text-text-secondary">
                    {catTasks.length}
                  </span>
                </div>

                {catTasks.length === 0 ? (
                  <p className="py-3 text-xs text-text-secondary">
                    No {meta.label.toLowerCase()} tasks in this view.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {catTasks.map((task) => (
                      <li
                        key={task.id}
                        className="flex items-start justify-between gap-2 rounded-inner border border-border/70 bg-surface-solid/90 px-3 py-2"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={task.done}
                            aria-label={`Mark "${task.title}" as ${
                              task.done ? 'not done' : 'done'
                            }`}
                            onClick={() => toggleTaskDone(task.id)}
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                              task.done
                                ? 'border-transparent text-white'
                                : 'border-border bg-bg hover:border-[var(--accent-primary)]'
                            }`}
                            style={
                              task.done
                                ? { backgroundColor: 'var(--accent-primary-btn)' }
                                : undefined
                            }
                          >
                            {task.done && (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-medium text-text-primary ${
                                task.done ? 'line-through opacity-60' : ''
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-text-secondary">
                              <span>{task.durationMinutes ?? 30} min</span>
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
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-0.5">
                          {!task.done && (
                            <button
                              type="button"
                              onClick={() =>
                                onScheduleTask(task.title, {
                                  category: task.category,
                                  durationMinutes: task.durationMinutes,
                                })
                              }
                              aria-label={`Schedule "${task.title}"`}
                              title="Schedule on timeline"
                              className="flex h-6 w-6 items-center justify-center rounded text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                            >
                              <CalendarPlus
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteTask(task.id)}
                            aria-label={`Delete "${task.title}"`}
                            className="flex h-6 w-6 items-center justify-center rounded text-text-secondary hover:bg-surface-muted hover:text-[var(--danger)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-3 pt-1">
                {isAddingHere ? (
                  <form
                    onSubmit={(e) => handleInlineAdd(e, cat)}
                    className="flex gap-1.5"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={inlineDraft}
                      onChange={(e) => setInlineDraft(e.target.value)}
                      placeholder={`Add ${meta.label.toLowerCase()} task...`}
                      className="min-w-0 flex-1 rounded-lg border border-border bg-surface-solid px-2.5 py-1 text-xs text-text-primary"
                    />
                    <button
                      type="submit"
                      className="burrow-btn-primary px-2.5 py-1 text-xs font-medium"
                    >
                      Add
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setInlineCategory(cat);
                      setInlineDraft('');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary transition-colors hover:text-text-primary"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Task
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
