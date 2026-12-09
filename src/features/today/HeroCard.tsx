import { useEffect, useRef, useState, type FormEvent } from 'react';
import { format, parseISO } from 'date-fns';
import { ArrowLeft } from 'lucide-react';
import { BurrowRabbitScene } from '../../art/BurrowRabbitScene';
import { CALM_DAILY_LINES } from '../../lib/copy';
import {
  formatHoursStat,
  freeMinutes,
  getDayIndex,
  getDayPeriod,
  getGreetingWord,
  getTodayDateStr,
  type DayPeriod,
} from '../../lib/time';
import type { Block } from '../../store/types';
import { useBurrowStore } from '../../store/useBurrowStore';

interface HeroCardProps {
  now: Date;
  selectedDate: string;
  dayBlocks: Block[];
  dayStart: string;
  dayEnd: string;
}

export function HeroCard({
  now,
  selectedDate,
  dayBlocks,
  dayStart,
  dayEnd,
}: HeroCardProps) {
  const settings = useBurrowStore((s) => s.settings);
  const theme = useBurrowStore((s) => s.theme);
  const setTheme = useBurrowStore((s) => s.setTheme);
  const namePromptDismissed = useBurrowStore((s) => s.namePromptDismissed);
  const updateSettings = useBurrowStore((s) => s.updateSettings);
  const dismissNamePrompt = useBurrowStore((s) => s.dismissNamePrompt);
  const setSelectedDate = useBurrowStore((s) => s.setSelectedDate);

  const [nameInput, setNameInput] = useState('');
  const [rabbitNotice, setRabbitNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const handleSceneInteract = (message: string) => {
    setRabbitNotice(message);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setRabbitNotice(null), 2400);
  };

  const todayStr = getTodayDateStr(now);
  const isToday = selectedDate === todayStr;
  const hour = now.getHours();
  const clockPeriod = getDayPeriod(hour);

  // Sync room period with manual light/dark theme toggle or Sun/Moon click
  const period: DayPeriod =
    theme === 'dark'
      ? 'night'
      : theme === 'light'
        ? clockPeriod === 'morning'
          ? 'morning'
          : 'afternoon'
        : clockPeriod;

  const isDayPeriod = period === 'morning' || period === 'afternoon';
  const greeting = getGreetingWord(hour);

  const displayName = settings.name.trim() || 'friend';
  const showNamePrompt = !namePromptDismissed && settings.name.trim() === '';

  const lineIndex = getDayIndex(selectedDate) % CALM_DAILY_LINES.length;
  const calmLine = CALM_DAILY_LINES[lineIndex] ?? CALM_DAILY_LINES[0]!;

  const formattedDate = format(parseISO(selectedDate), 'EEE, MMM d');
  const freeHrs = formatHoursStat(freeMinutes(dayBlocks, dayStart, dayEnd));

  const handleToggleDayNight = () => {
    setTheme(isDayPeriod ? 'dark' : 'light');
  };

  const handleSaveName = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (trimmed) {
      updateSettings({ name: trimmed });
    } else {
      dismissNamePrompt();
    }
  };

  return (
    <section
      aria-label="Greeting and day overview"
      className="burrow-card relative h-full overflow-hidden p-0 sm:min-h-[275px]"
    >
      {/* Full-bleed illustrated room backdrop */}
      <div className="relative aspect-[760/300] w-full sm:aspect-auto sm:absolute sm:inset-0 sm:h-full">
        <BurrowRabbitScene
          period={period}
          onInteract={handleSceneInteract}
          onToggleDayNight={handleToggleDayNight}
          className="h-full w-full"
        />
        {rabbitNotice && (
          <span
            role="status"
            className="pointer-events-none absolute right-3 top-3 rounded-full bg-surface-solid/90 px-3 py-1 text-[11px] font-medium text-text-primary shadow-sm backdrop-blur-sm"
          >
            {rabbitNotice}
          </span>
        )}
      </div>

      {/* Greeting card: clean inset below scene on narrow mobile, floating bottom-left on >= 640px */}
      <div className="relative z-10 p-3 sm:absolute sm:bottom-3 sm:left-3 sm:max-w-[205px] sm:p-0">
        <div
          className="rounded-[16px] px-4 py-3 text-white shadow-md backdrop-blur-sm sm:px-3.5 sm:py-2.5"
          style={{
            backgroundColor: 'rgba(74, 116, 86, 0.94)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <h1 className="font-serif text-xl font-normal leading-snug tracking-tight text-white sm:text-lg">
              {greeting}, <strong className="font-semibold">{displayName}</strong>
            </h1>

            {!isToday && (
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-medium text-white transition-colors hover:bg-white/30"
              >
                <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                Today
              </button>
            )}
          </div>

          <p className="mt-1 text-[11px] font-medium text-white/90">
            {formattedDate} · {isToday ? `today ${freeHrs} free` : `${freeHrs} free`}
          </p>

          <p className="mt-1 text-[11px] leading-snug text-white/85">
            {calmLine}
          </p>

          {showNamePrompt && (
            <form
              onSubmit={handleSaveName}
              className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-inner bg-black/15 p-2"
            >
              <label htmlFor="onboarding-name" className="sr-only">
                What should Burrow call you?
              </label>
              <input
                id="onboarding-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="What should I call you?"
                className="min-w-[130px] flex-1 rounded-lg border border-white/25 bg-white/95 px-2.5 py-1 text-xs text-[#2B2A28] placeholder:text-[#6B675F]"
              />
              <button
                type="submit"
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#3A5E44] transition-colors hover:bg-white/90"
              >
                Save
              </button>
              <button
                type="button"
                onClick={dismissNamePrompt}
                className="rounded-lg px-2 py-1 text-xs font-medium text-white/85 hover:bg-white/15 hover:text-white"
              >
                Skip
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
