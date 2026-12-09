import { useState } from 'react';
import { addDays, format, getISOWeek, parseISO } from 'date-fns';
import {
  Briefcase,
  Coffee,
  Heart,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_META } from '../../lib/copy';
import {
  doneMinutes,
  formatHoursStat,
  freeMinutes,
  getTodayDateStr,
  getWeekDays,
  plannedMinutes,
} from '../../lib/time';
import type { Category } from '../../store/types';
import { useBurrowStore } from '../../store/useBurrowStore';

interface InsightsViewProps {
  now: Date;
}

const CATEGORY_ICON: Record<Category, typeof Briefcase> = {
  focus: Briefcase,
  meeting: Users,
  personal: Sparkles,
  health: Heart,
  break: Coffee,
};

export function InsightsView({ now }: InsightsViewProps) {
  const blocks = useBurrowStore((s) => s.blocks);
  const settings = useBurrowStore((s) => s.settings);
  const [whichWeek, setWhichWeek] = useState<'this' | 'last'>('this');

  const todayStr = getTodayDateStr(now);
  const anchorStr =
    whichWeek === 'this'
      ? todayStr
      : format(addDays(parseISO(todayStr), -7), 'yyyy-MM-dd');

  const weekDays = getWeekDays(anchorStr);
  const weekNum = getISOWeek(parseISO(weekDays[0]!));
  const weekRange = `${format(parseISO(weekDays[0]!), 'MMM d')} – ${format(
    parseISO(weekDays[6]!),
    'MMM d',
  )}`;

  const weekBlocks = blocks.filter((b) => weekDays.includes(b.date));
  const totalPlannedMins = weekDays.reduce(
    (sum, d) => sum + plannedMinutes(weekBlocks.filter((b) => b.date === d)),
    0,
  );
  const totalFreeMins = weekDays.reduce(
    (sum, d) =>
      sum +
      freeMinutes(
        weekBlocks.filter((b) => b.date === d),
        settings.dayStart,
        settings.dayEnd,
      ),
    0,
  );
  const totalActualFocusMins = weekBlocks.reduce(
    (sum, b) => sum + (b.actualMinutes ?? 0),
    0,
  );

  const doneCount = weekBlocks.filter((b) => b.done).length;
  const donePct =
    weekBlocks.length > 0
      ? Math.round((doneCount / weekBlocks.length) * 100)
      : 0;

  const rhythmHeadline = (() => {
    if (weekBlocks.length === 0) {
      return 'A blank canvas waiting for shape.';
    }
    if (donePct >= 70 && totalPlannedMins >= 600) {
      return 'An eventful week with a steady rhythm.';
    }
    if (donePct >= 50) {
      return 'A balanced week with room to breathe.';
    }
    if (totalPlannedMins < 360) {
      return 'A quiet week with lots of open space.';
    }
    return 'A full week — take it one block at a time.';
  })();

  // Category breakdown
  const categoryStats = CATEGORIES.map((cat) => {
    const catBlocks = weekBlocks.filter((b) => b.category === cat);
    const planned = plannedMinutes(catBlocks);
    const done = doneMinutes(catBlocks);
    return { cat, planned, done, count: catBlocks.length };
  });

  const maxCategoryMins = Math.max(
    60,
    ...categoryStats.map((c) => c.planned),
  );

  const topCategory = [...categoryStats].sort((a, b) => b.planned - a.planned)[0];
  const emptyCategories = categoryStats.filter((c) => c.planned === 0);

  // Daily bars
  const dayStats = weekDays.map((dateStr) => {
    const dayBlocks = weekBlocks.filter((b) => b.date === dateStr);
    return {
      dateStr,
      label: format(parseISO(dateStr), 'EEE'),
      planned: plannedMinutes(dayBlocks),
      done: doneMinutes(dayBlocks),
    };
  });
  const maxDayMins = Math.max(60, ...dayStats.map((d) => d.planned));

  // Generate dynamic human-friendly insights
  const insights: {
    icon: typeof Sparkles;
    color: string;
    bg: string;
    title: string;
    body: string;
  }[] = [];

  if (topCategory && topCategory.planned > 0) {
    const meta = CATEGORY_META[topCategory.cat];
    insights.push({
      icon: CATEGORY_ICON[topCategory.cat],
      color: meta.dotVar,
      bg: meta.bgVar,
      title: `${meta.label} gets the most space`,
      body: `${formatHoursStat(topCategory.planned)} planned across ${
        topCategory.count
      } ${topCategory.count === 1 ? 'block' : 'blocks'} (${formatHoursStat(
        topCategory.done,
      )} completed).`,
    });
  }

  if (totalActualFocusMins > 0) {
    insights.push({
      icon: TrendingUp,
      color: 'var(--accent-primary)',
      bg: 'var(--accent-primary-soft)',
      title: 'Saved focus sessions',
      body: `You logged ${formatHoursStat(
        totalActualFocusMins,
      )} of deliberate timer focus so far this week.`,
    });
  }

  if (emptyCategories.length > 0 && weekBlocks.length > 0) {
    const pick =
      emptyCategories.find((c) => c.cat === 'health' || c.cat === 'break') ??
      emptyCategories[0]!;
    const meta = CATEGORY_META[pick.cat];
    insights.push({
      icon: CATEGORY_ICON[pick.cat],
      color: meta.dotVar,
      bg: meta.bgVar,
      title: `${meta.label} is missing`,
      body: `No time blocked for ${meta.label.toLowerCase()} yet this week. Maybe tuck a short block into an open gap?`,
    });
  }

  if (insights.length < 3) {
    insights.push({
      icon: Sparkles,
      color: 'var(--accent-secondary)',
      bg: 'var(--accent-secondary-soft)',
      title: 'Breathing room',
      body: `${formatHoursStat(
        totalFreeMins,
      )} remains open across your ${settings.dayStart}–${settings.dayEnd} window.`,
    });
  }

  return (
    <section aria-label="Weekly insights" className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs text-text-secondary">Where your time went</p>
          <h1 className="font-serif text-2xl font-medium text-text-primary sm:text-3xl">
            Your <strong className="font-semibold">insights</strong>
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Select week for insights"
          className="inline-flex rounded-inner border border-border bg-surface-solid p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={whichWeek === 'this'}
            onClick={() => setWhichWeek('this')}
            className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
              whichWeek === 'this'
                ? 'bg-surface-muted text-text-primary'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            This week
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={whichWeek === 'last'}
            onClick={() => setWhichWeek('last')}
            className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
              whichWeek === 'last'
                ? 'bg-surface-muted text-text-primary'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Last week
          </button>
        </div>
      </div>

      {/* Main Weekly Report Card */}
      <div className="burrow-card p-5 sm:p-7">
        <p className="text-xs text-text-secondary">
          Your weekly report · Week {weekNum} · {weekRange}
        </p>
        <h2 className="mt-1 font-serif text-xl font-medium text-text-primary sm:text-2xl">
          {rhythmHeadline}
        </h2>

        {/* 4 Summary Metrics */}
        <div className="mt-5 grid grid-cols-2 gap-4 border-y border-border/70 py-5 sm:grid-cols-4">
          <div>
            <p className="font-serif text-2xl font-medium tabular-nums text-text-primary sm:text-3xl">
              {formatHoursStat(totalPlannedMins)}
            </p>
            <p className="mt-0.5 text-xs text-text-secondary">planned</p>
          </div>
          <div>
            <p className="font-serif text-2xl font-medium tabular-nums text-text-primary sm:text-3xl">
              {donePct}%
            </p>
            <p className="mt-0.5 text-xs text-text-secondary">blocks done</p>
          </div>
          <div>
            <p className="font-serif text-2xl font-medium tabular-nums text-text-primary sm:text-3xl">
              {formatHoursStat(totalActualFocusMins)}
            </p>
            <p className="mt-0.5 text-xs text-text-secondary">focus time</p>
          </div>
          <div>
            <p className="font-serif text-2xl font-medium tabular-nums text-text-primary sm:text-3xl">
              {formatHoursStat(totalFreeMins)}
            </p>
            <p className="mt-0.5 text-xs text-text-secondary">free time</p>
          </div>
        </div>

        {/* Bottom 2-column detail */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Dynamic Insights */}
          <div className="space-y-3 lg:col-span-6">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
              Insights
            </h3>
            <ul className="space-y-2.5">
              {insights.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.title}
                    className="flex items-start gap-3 rounded-inner border border-border/70 bg-bg/55 p-3.5"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: item.bg, color: item.color }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
                        {item.body}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Right: Where your time went + Days compared */}
          <div className="space-y-6 lg:col-span-6">
            <div>
              <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                Where your time went
              </h3>
              <ul className="space-y-2.5">
                {categoryStats.map(({ cat, planned, done }) => {
                  const meta = CATEGORY_META[cat];
                  const Icon = CATEGORY_ICON[cat];
                  const plannedPct = Math.round((planned / maxCategoryMins) * 100);
                  const doneWidth =
                    planned > 0 ? Math.round((done / maxCategoryMins) * 100) : 0;

                  return (
                    <li
                      key={cat}
                      className="grid grid-cols-[100px_1fr_44px] items-center gap-3 text-xs"
                    >
                      <span className="flex items-center gap-2 font-medium text-text-primary">
                        <Icon
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: meta.dotVar }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{meta.label}</span>
                      </span>

                      <div className="relative h-2.5 overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="absolute inset-y-0 left-0 rounded-full opacity-35"
                          style={{
                            width: `${plannedPct}%`,
                            backgroundColor: meta.dotVar,
                          }}
                        />
                        <div
                          className="absolute inset-y-0 left-0 rounded-full"
                          style={{
                            width: `${doneWidth}%`,
                            backgroundColor: meta.dotVar,
                          }}
                        />
                      </div>

                      <span className="text-right tabular-nums text-text-secondary">
                        {formatHoursStat(planned)}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-[11px] text-text-secondary">
                light = planned · bold = done
              </p>
            </div>

            <div>
              <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                Days compared
              </h3>
              <div className="grid grid-cols-7 gap-2 rounded-inner border border-border/70 bg-bg/45 px-3 py-4">
                {dayStats.map((d) => {
                  const plannedH =
                    d.planned > 0
                      ? Math.max(12, Math.round((d.planned / maxDayMins) * 100))
                      : 0;
                  const doneH =
                    d.done > 0
                      ? Math.max(10, Math.round((d.done / maxDayMins) * 100))
                      : 0;

                  return (
                    <div
                      key={d.dateStr}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <div
                        className="relative flex h-20 w-5 items-end overflow-hidden rounded-full bg-surface-muted/70"
                        title={`${d.label}: ${formatHoursStat(
                          d.done,
                        )} done of ${formatHoursStat(d.planned)} planned`}
                      >
                        <div
                          className="absolute inset-x-0 bottom-0 rounded-full opacity-35"
                          style={{
                            height: `${plannedH}%`,
                            backgroundColor: 'var(--accent-primary)',
                          }}
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 rounded-full"
                          style={{
                            height: `${doneH}%`,
                            backgroundColor: 'var(--accent-primary)',
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-text-secondary">
                        {d.label}
                      </span>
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
