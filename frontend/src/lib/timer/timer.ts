/** A focus timer is worked out from clock times, so it survives closing the app. */
export type Timer = {
  goalId: string;
  date: string; // the planner day the time will be saved to
  startedAt: number | null; // null while paused
  banked: number; // seconds collected before the latest start
};

const LIMIT = 12 * 3600; // a forgotten timer stops counting after 12 hours

export const elapsed = (timer: Timer, now: number) =>
  Math.min(
    LIMIT,
    timer.banked + (timer.startedAt ? Math.floor(Math.max(0, now - timer.startedAt) / 1000) : 0),
  );

export const pause = (timer: Timer, now: number): Timer => ({
  ...timer,
  banked: elapsed(timer, now),
  startedAt: null,
});

export const clock = (seconds: number) =>
  [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');

export const startTimer = (goalId: string, date: string): Timer => ({
  goalId,
  date,
  startedAt: Date.now(),
  banked: 0,
});
