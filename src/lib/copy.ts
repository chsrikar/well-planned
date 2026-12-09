import type { Category } from '../store/types';

export const CALM_DAILY_LINES: readonly string[] = [
  'One quiet block at a time.',
  'Small, steady steps still move the day.',
  'Leave room to breathe between the things that matter.',
  'You only need to do what is right in front of you.',
  'Progress does not have to feel hurried.',
  'Protect a gentle pace; the rest can wait.',
  'Notice what is already enough today.',
  'Give your attention a clear place to land.',
  'Unscheduled hours are part of a good plan.',
  'Finish one thing kindly before reaching for the next.',
];

export interface PlannerTip {
  title: string;
  body: string;
}

export const PLANNER_TIPS: readonly PlannerTip[] = [
  {
    title: 'Match focus to your clearest hours',
    body: 'Place your heaviest thinking block in the 2-hour window when your mind feels freshest, before inbox noise accumulates.',
  },
  {
    title: 'Bundle meetings together',
    body: 'Group calls back-to-back in one half of the day so the other half stays unbroken for deep work.',
  },
  {
    title: 'Plan the transition, not just the work',
    body: 'Leave a 10–15 minute gap after intense sessions to jot down where you stopped and refill your water.',
  },
  {
    title: 'Name blocks by outcome, not topic',
    body: 'Instead of "Project X", write "Draft 3 options for Project X" so starting takes zero guesswork.',
  },
  {
    title: 'Protect at least a third of your day',
    body: 'An overbooked timeline breaks on the first surprise. Open gaps absorb delays without derailing everything.',
  },
  {
    title: 'Use a shutdown ritual',
    body: 'A short 15-minute prep block at the end of the afternoon clears mental clutter for the evening.',
  },
  {
    title: 'Move your body between screens',
    body: 'Schedule a short walk or stretch as a real Health or Break block—if it is on the timeline, it happens.',
  },
  {
    title: 'Right-size your weekly intentions',
    body: 'Three clear intentions beat ten hopeful ones. Let the week card hold only what truly matters.',
  },
  {
    title: 'Start small when resistance is high',
    body: 'Use the 25-minute focus timer to lower the threshold; momentum usually shows up around minute seven.',
  },
  {
    title: 'Keep lunch unscheduled from work',
    body: 'Treating meals as real blocks stops meetings from quietly creeping across the middle of your day.',
  },
  {
    title: 'Review tomorrow before closing today',
    body: 'Picking your first morning block the evening before lets you start calm instead of reactive.',
  },
  {
    title: 'Separate capture from commitment',
    body: 'Park loose errands in Tasks first, and only pull them onto your timeline when you know where they fit.',
  },
];

export interface CategoryMeta {
  label: string;
  dotVar: string;
  bgVar: string;
  textVar: string;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  focus: {
    label: 'Focus',
    dotVar: 'var(--cat-focus)',
    bgVar: 'var(--cat-focus-bg)',
    textVar: 'var(--cat-focus-text)',
  },
  meeting: {
    label: 'Meeting',
    dotVar: 'var(--cat-meeting)',
    bgVar: 'var(--cat-meeting-bg)',
    textVar: 'var(--cat-meeting-text)',
  },
  personal: {
    label: 'Personal',
    dotVar: 'var(--cat-personal)',
    bgVar: 'var(--cat-personal-bg)',
    textVar: 'var(--cat-personal-text)',
  },
  health: {
    label: 'Health',
    dotVar: 'var(--cat-health)',
    bgVar: 'var(--cat-health-bg)',
    textVar: 'var(--cat-health-text)',
  },
  break: {
    label: 'Break',
    dotVar: 'var(--cat-break)',
    bgVar: 'var(--cat-break-bg)',
    textVar: 'var(--cat-break-text)',
  },
};

export const CATEGORIES: readonly Category[] = [
  'focus',
  'meeting',
  'personal',
  'health',
  'break',
];
