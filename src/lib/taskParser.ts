import type { Category } from '../store/types';

export interface ParsedTaskInput {
  title: string;
  durationMinutes?: number;
  category?: Category;
  important: boolean;
}

const TAG_MAP: Record<string, Category> = {
  focus: 'focus',
  work: 'focus',
  deep: 'focus',
  meeting: 'meeting',
  meetings: 'meeting',
  call: 'meeting',
  personal: 'personal',
  me: 'personal',
  household: 'personal',
  family: 'personal',
  health: 'health',
  workout: 'health',
  break: 'break',
  rest: 'break',
};

/**
 * Parses quick inline task tokens:
 * - Duration: `30m`, `45min`, `1.5h`, `2h`
 * - Category: `#Focus`, `#Meeting`, `#Personal`, `#Health`, `#Break` (plus common aliases)
 * - Important: `!` standalone token or trailing `!`
 */
export function parseSmartTask(raw: string): ParsedTaskInput {
  let text = raw.trim();
  let important = false;
  let category: Category | undefined;
  let durationMinutes: number | undefined;

  // Match standalone ! or trailing !
  if (/(?:^|\s)!(?=\s|$)/.test(text) || /!$/.test(text)) {
    important = true;
    text = text.replace(/(?:^|\s)!(?=\s|$)/g, ' ').replace(/!+$/, '');
  }

  // Match #category tags
  text = text.replace(/#([a-zA-Z]+)/g, (full, word: string) => {
    const mapped = TAG_MAP[word.toLowerCase()];
    if (mapped && !category) {
      category = mapped;
      return ' ';
    }
    return full;
  });

  // Match durations like 90m, 45min, 1.5h, 2hr
  text = text.replace(
    /(?:^|\s)(\d+(?:\.\d+)?)\s*(h|hr|hrs|m|min|mins)(?=\s|$)/gi,
    (_full, numStr: string, unit: string) => {
      if (durationMinutes === undefined) {
        const val = parseFloat(numStr);
        if (!Number.isNaN(val) && val > 0) {
          const isHours = unit.toLowerCase().startsWith('h');
          durationMinutes = Math.max(5, Math.min(480, Math.round(isHours ? val * 60 : val)));
        }
        return ' ';
      }
      return _full;
    },
  );

  const cleanTitle = text.replace(/\s+/g, ' ').trim();

  return {
    title: cleanTitle || raw.trim(),
    durationMinutes,
    category,
    important,
  };
}
