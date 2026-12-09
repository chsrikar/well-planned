import { describe, expect, it } from 'vitest';
import { parseSmartTask } from './taskParser';

describe('parseSmartTask', () => {
  it('extracts duration, category, and important flag', () => {
    expect(parseSmartTask('Write proposal 90m #Focus !')).toEqual({
      title: 'Write proposal',
      durationMinutes: 90,
      category: 'focus',
      important: true,
    });
  });

  it('supports decimal hours and category aliases', () => {
    expect(parseSmartTask('Sort tax documents 1.5h #Household')).toEqual({
      title: 'Sort tax documents',
      durationMinutes: 90,
      category: 'personal',
      important: false,
    });
  });

  it('keeps plain titles intact', () => {
    expect(parseSmartTask('Water the plants')).toEqual({
      title: 'Water the plants',
      durationMinutes: undefined,
      category: undefined,
      important: false,
    });
  });
});
