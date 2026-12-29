import { describe, expect, it } from 'vitest';
import { clock, elapsed, pause, type Timer } from './timer';

const timer: Timer = { goalId: 'a', date: '2027-01-01', startedAt: 1000, banked: 30 };

describe('focus timer', () => {
  it('counts from clock time, including time the app was closed', () => {
    expect(elapsed(timer, 61_000)).toBe(90);
  });

  it('stops counting while paused and after 12 hours', () => {
    expect(elapsed(pause(timer, 11_000), 999_000)).toBe(40);
    expect(elapsed(timer, 1e12)).toBe(43_200);
    expect(clock(90)).toBe('01:30');
  });
});
