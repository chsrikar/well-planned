import type { Ritual, Settings } from '../store/types';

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
