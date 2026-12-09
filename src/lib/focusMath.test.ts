import { describe, expect, it } from 'vitest';
import { getFocusMetrics, type FocusSession } from './focusMath';

describe('focusMath', () => {
  it('computes deterministic remaining and elapsed seconds from timestamps', () => {
    const startMs = 1_700_000_000_000;
    const session: FocusSession = {
      blockId: 'b1',
      blockTitle: 'Focus time',
      totalSeconds: 1500,
      endsAtMs: startMs + 1500_000,
      pausedRemainingSeconds: 1500,
      elapsedSecondsBase: 0,
      runningSinceMs: startMs,
      running: true,
      completed: false,
      expanded: true,
    };

    const m = getFocusMetrics(session, startMs + 300_000); // 5 min later
    expect(m.remainingSeconds).toBe(1200);
    expect(m.elapsedSeconds).toBe(300);
    expect(m.progressPct).toBeCloseTo(20);
  });

  it('clamps remainingSeconds to 0 once endsAtMs passes', () => {
    const startMs = 1_700_000_000_000;
    const session: FocusSession = {
      blockId: 'b1',
      blockTitle: 'Focus time',
      totalSeconds: 600,
      endsAtMs: startMs + 600_000,
      pausedRemainingSeconds: 600,
      elapsedSecondsBase: 0,
      runningSinceMs: startMs,
      running: true,
      completed: false,
      expanded: false,
    };

    const m = getFocusMetrics(session, startMs + 700_000);
    expect(m.remainingSeconds).toBe(0);
    expect(m.progressPct).toBe(100);
  });
});
