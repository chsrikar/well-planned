import { describe, expect, it } from 'vitest';
import {
  buildTimelineEntries,
  currentBlock,
  doneMinutes,
  findOverlappingBlocks,
  freeGaps,
  freeMinutes,
  isValidTimeRange,
  nextBlock,
  plannedMinutes,
} from './time';
import type { Block } from '../store/types';

function makeBlock(
  id: string,
  start: string,
  end: string,
  done = false,
): Block {
  return {
    id,
    date: '2026-12-10',
    start,
    end,
    title: `Block ${id}`,
    category: 'focus',
    done,
  };
}

describe('time utilities', () => {
  describe('plannedMinutes & doneMinutes', () => {
    it('returns 0 for an empty day', () => {
      expect(plannedMinutes([])).toBe(0);
      expect(doneMinutes([])).toBe(0);
    });

    it('merges overlapping blocks without double-counting', () => {
      const blocks = [
        makeBlock('1', '09:00', '10:30', true),
        makeBlock('2', '10:00', '11:00', false),
        makeBlock('3', '14:00', '15:00', true),
      ];
      expect(plannedMinutes(blocks)).toBe(180); // 09:00-11:00 (120) + 14:00-15:00 (60)
      expect(doneMinutes(blocks)).toBe(150); // 09:00-10:30 (90) + 14:00-15:00 (60)
    });

    it('handles blocks ending at midnight 00:00', () => {
      const blocks = [makeBlock('late', '22:30', '00:00')];
      expect(plannedMinutes(blocks)).toBe(90);
      expect(isValidTimeRange('22:30', '00:00')).toBe(true);
      expect(isValidTimeRange('00:00', '00:00')).toBe(false);
    });
  });

  describe('freeGaps & freeMinutes', () => {
    it('returns full day window on an empty day', () => {
      const gaps = freeGaps([], '07:00', '22:00');
      expect(gaps).toHaveLength(1);
      expect(gaps[0]).toMatchObject({
        start: '07:00',
        end: '22:00',
        durationMinutes: 15 * 60,
      });
      expect(freeMinutes([], '07:00', '22:00')).toBe(900);
    });

    it('merges overlapping blocks and ignores blocks outside day window', () => {
      const blocks = [
        makeBlock('early', '05:30', '06:30'),
        makeBlock('a', '08:00', '10:00'),
        makeBlock('b', '09:30', '11:00'),
        makeBlock('c', '21:00', '23:00'),
      ];
      const gaps = freeGaps(blocks, '07:00', '22:00');
      expect(gaps.map((g) => `${g.start}-${g.end}`)).toEqual([
        '07:00-08:00',
        '11:00-21:00',
      ]);
      expect(freeMinutes(blocks, '07:00', '22:00')).toBe(60 + 600);
    });

    it('handles dayEnd at midnight 00:00 and block ending at 00:00', () => {
      const blocks = [
        makeBlock('day', '09:00', '17:00'),
        makeBlock('night', '22:00', '00:00'),
      ];
      const gaps = freeGaps(blocks, '08:00', '00:00');
      expect(gaps.map((g) => `${g.start}-${g.end}`)).toEqual([
        '08:00-09:00',
        '17:00-22:00',
      ]);
      expect(freeMinutes(blocks, '08:00', '00:00')).toBe(360);
    });
  });

  describe('currentBlock & nextBlock', () => {
    it('finds current block inclusively at start and exclusively at end', () => {
      const blocks = [
        makeBlock('1', '09:00', '10:00'),
        makeBlock('2', '10:00', '11:00'),
      ];
      expect(currentBlock(blocks, 9 * 60)?.id).toBe('1');
      expect(currentBlock(blocks, 10 * 60)?.id).toBe('2');
      expect(currentBlock(blocks, 11 * 60)).toBeNull();
    });

    it('handles a block ending at midnight 00:00 at 23:45', () => {
      const blocks = [makeBlock('late', '22:00', '00:00')];
      expect(currentBlock(blocks, 23 * 60 + 45)?.id).toBe('late');
    });

    it('prefers incomplete block when overlapping at nowMinutes', () => {
      const blocks = [
        makeBlock('doneOne', '09:00', '10:00', true),
        makeBlock('openOne', '09:30', '10:30', false),
      ];
      expect(currentBlock(blocks, 9 * 60 + 45)?.id).toBe('openOne');
    });

    it('finds the next upcoming block', () => {
      const blocks = [
        makeBlock('1', '09:00', '10:00'),
        makeBlock('2', '13:30', '14:30'),
      ];
      expect(nextBlock(blocks, 10 * 60 + 15)?.id).toBe('2');
      expect(nextBlock(blocks, 14 * 60)).toBeNull();
    });
  });

  describe('findOverlappingBlocks & buildTimelineEntries', () => {
    it('detects overlapping blocks while excluding self', () => {
      const blocks = [
        makeBlock('1', '09:00', '10:00'),
        makeBlock('2', '10:00', '11:00'),
      ];
      expect(
        findOverlappingBlocks({ id: '1', start: '09:00', end: '10:00' }, blocks),
      ).toHaveLength(0);
      expect(
        findOverlappingBlocks({ start: '09:45', end: '10:15' }, blocks).map(
          (b) => b.id,
        ),
      ).toEqual(['1', '2']);
    });

    it('interleaves free gaps and sorted blocks in timeline', () => {
      const blocks = [
        makeBlock('2', '12:00', '13:00'),
        makeBlock('1', '09:00', '10:30'),
      ];
      const entries = buildTimelineEntries(blocks, '07:00', '22:00');
      expect(
        entries.map((e) =>
          e.type === 'block'
            ? `block:${e.block.id}`
            : `gap:${e.gap.start}-${e.gap.end}`,
        ),
      ).toEqual([
        'gap:07:00-09:00',
        'block:1',
        'gap:10:30-12:00',
        'block:2',
        'gap:13:00-22:00',
      ]);
    });
  });
});
