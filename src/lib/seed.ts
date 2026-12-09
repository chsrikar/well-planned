import type {
  Block,
  DailyPriority,
  Note,
  Ritual,
  Settings,
  Task,
  WeekIntention,
} from '../store/types';
import { getIsoWeekKey, getTodayDateStr } from './time';

export const SAMPLE_ID_PREFIX = 'sample-';

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  dayStart: '07:00',
  dayEnd: '22:00',
  chime: false,
};

export const DEFAULT_RITUALS: Ritual[] = [
  { id: 'rit-movement', label: 'Movement', icon: 'activity' },
  { id: 'rit-no-phone', label: 'No phone AM', icon: 'phone-off' },
  { id: 'rit-water', label: 'Drink water', icon: 'droplets' },
  { id: 'rit-wind-down', label: 'Evening calm', icon: 'moon' },
];

export function createSampleData(todayStr: string = getTodayDateStr()): {
  blocks: Block[];
  tasks: Task[];
  intentions: WeekIntention[];
  priorities: DailyPriority[];
  rituals: Ritual[];
  notes: Note[];
} {
  const isoWeek = getIsoWeekKey(todayStr);

  const blocks: Block[] = [
    {
      id: `${SAMPLE_ID_PREFIX}block-1`,
      date: todayStr,
      start: '07:45',
      end: '08:30',
      title: 'Morning routine & tea',
      category: 'personal',
      note: 'Slow start before opening messages',
      done: true,
    },
    {
      id: `${SAMPLE_ID_PREFIX}block-2`,
      date: todayStr,
      start: '09:00',
      end: '10:45',
      title: 'Deep work: Outline next milestone',
      category: 'focus',
      note: 'Keep tabs closed until draft is done',
      done: false,
    },
    {
      id: `${SAMPLE_ID_PREFIX}block-3`,
      date: todayStr,
      start: '12:30',
      end: '13:15',
      title: 'Lunch & short walk outside',
      category: 'health',
      done: false,
      lookingForward: true,
    },
    {
      id: `${SAMPLE_ID_PREFIX}block-4`,
      date: todayStr,
      start: '14:30',
      end: '15:15',
      title: 'Design sync with team',
      category: 'meeting',
      note: 'Share two rough directions',
      done: false,
    },
    {
      id: `${SAMPLE_ID_PREFIX}block-5`,
      date: todayStr,
      start: '17:00',
      end: '17:30',
      title: 'Wrap-up & prep tomorrow',
      category: 'break',
      done: false,
    },
  ];

  const tasks: Task[] = [
    {
      id: `${SAMPLE_ID_PREFIX}task-1`,
      title: 'Reply to Maya about studio notes',
      done: false,
      createdAt: new Date().toISOString(),
      durationMinutes: 20,
      category: 'meeting',
      important: true,
    },
    {
      id: `${SAMPLE_ID_PREFIX}task-2`,
      title: 'Refill desk plant watering can',
      done: true,
      createdAt: new Date().toISOString(),
      durationMinutes: 15,
      category: 'personal',
    },
    {
      id: `${SAMPLE_ID_PREFIX}task-3`,
      title: 'Pick reading book for the weekend',
      done: false,
      createdAt: new Date().toISOString(),
      durationMinutes: 20,
      category: 'break',
    },
    {
      id: `${SAMPLE_ID_PREFIX}task-4`,
      title: 'Book dentist checkup',
      done: false,
      createdAt: new Date().toISOString(),
      durationMinutes: 15,
      category: 'health',
      important: true,
    },
    {
      id: `${SAMPLE_ID_PREFIX}task-5`,
      title: 'Review Q2 budget notes',
      done: false,
      createdAt: new Date().toISOString(),
      durationMinutes: 45,
      category: 'focus',
    },
  ];

  const intentions: WeekIntention[] = [
    {
      id: `${SAMPLE_ID_PREFIX}int-1`,
      isoWeek,
      text: 'Protect morning focus before checking email',
      done: true,
    },
    {
      id: `${SAMPLE_ID_PREFIX}int-2`,
      isoWeek,
      text: 'Take three screen-free lunch breaks',
      done: false,
    },
    {
      id: `${SAMPLE_ID_PREFIX}int-3`,
      isoWeek,
      text: 'Finish project outline calmly by Friday',
      done: false,
    },
  ];

  const priorities: DailyPriority[] = [
    {
      id: `${SAMPLE_ID_PREFIX}pri-1`,
      date: todayStr,
      title: 'Deep work: Outline next milestone',
      done: false,
      durationMinutes: 105,
      category: 'focus',
      linkedBlockId: `${SAMPLE_ID_PREFIX}block-2`,
    },
    {
      id: `${SAMPLE_ID_PREFIX}pri-2`,
      date: todayStr,
      title: 'Book dentist checkup',
      done: false,
      durationMinutes: 15,
      category: 'health',
    },
  ];

  const notes: Note[] = [
    {
      id: `${SAMPLE_ID_PREFIX}note-1`,
      title: 'Weekend idea',
      body: 'Pick up fresh coffee beans and take a slow walk through the park before noon.',
      pinned: true,
      tint: 'sage',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: `${SAMPLE_ID_PREFIX}note-2`,
      body: 'Try keeping notifications silenced during the morning focus block this week.',
      tint: 'neutral',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  return {
    blocks,
    tasks,
    intentions,
    priorities,
    rituals: DEFAULT_RITUALS,
    notes,
  };
}
