export interface FocusSession {
  blockId: string;
  blockTitle: string;
  blockEnd?: string;
  totalSeconds: number;
  endsAtMs: number | null;
  pausedRemainingSeconds: number;
  elapsedSecondsBase: number;
  runningSinceMs: number | null;
  running: boolean;
  completed: boolean;
  expanded: boolean;
}

export interface FocusMetrics {
  remainingSeconds: number;
  elapsedSeconds: number;
  progressPct: number;
}

export function getFocusMetrics(
  session: FocusSession,
  nowMs: number = Date.now(),
): FocusMetrics {
  let remainingSeconds = session.pausedRemainingSeconds;
  let elapsedSeconds = session.elapsedSecondsBase;

  if (session.completed) {
    remainingSeconds = 0;
  } else if (session.running && session.endsAtMs !== null) {
    remainingSeconds = Math.max(0, Math.ceil((session.endsAtMs - nowMs) / 1000));
    const stretch = session.runningSinceMs
      ? Math.max(0, Math.floor((nowMs - session.runningSinceMs) / 1000))
      : 0;
    elapsedSeconds = session.elapsedSecondsBase + stretch;
  }

  const progressPct =
    session.totalSeconds > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((session.totalSeconds - remainingSeconds) / session.totalSeconds) *
              100,
          ),
        )
      : 100;

  return { remainingSeconds, elapsedSeconds, progressPct };
}
