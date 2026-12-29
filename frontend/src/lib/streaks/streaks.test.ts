import { describe, expect, it } from 'vitest';
import type { GoalHistory } from '../time/types';
import { goalStreak, overallStreak } from './streaks';

const settings = { timeZone: 'Asia/Karachi', dayStartMinutes: 0, weekStartsOn: 1 };
const goal: GoalHistory = {
  startsOn: '2027-01-01',
  endsOn: null,
  archivedOn: null,
  schedules: [{ effectiveFrom: '2027-01-01', effectiveTo: null, cadence: { type: 'daily' } }],
  pauses: [],
  restDays: [{ startsOn: '2027-01-03', endsOn: '2027-01-03', approvedAt: '2027-01-01T00:00:00Z' }],
  completed: new Set(['2027-01-01', '2027-01-02', '2027-01-04', '2027-01-06']),
  skipped: new Set(['2027-01-05']),
};

describe('streaks', () => {
  it('matches the worked example in the PRD', () => {
    const days = [1, 2, 3, 4, 5, 6, 7].map((d) => `2027-01-0${d}`);
    // Each value is the streak once that day has ended, before anything later is recorded.
    const after = days.map((day, i) => {
      const soFar = { ...goal, completed: new Set([...goal.completed].filter((d) => d <= day)) };
      return goalStreak(soFar, `2027-01-0${i + 2}`, settings).current;
    });
    expect(after).toEqual([1, 2, 2, 3, 0, 1, 0]);
    expect(goalStreak(goal, '2027-01-08', settings).longest).toBe(3);
  });

  it('keeps the streak while today is still open', () => {
    expect(goalStreak(goal, '2027-01-07', settings).current).toBe(1);
  });

  it('keeps the overall streak when any one goal is done', () => {
    const other = { ...goal, completed: new Set(['2027-01-05']), skipped: new Set<string>() };
    expect(overallStreak([goal, other], '2027-01-07', settings).current).toBe(5);
  });

  it('notes a run that beats an earlier one', () => {
    const later = {
      ...goal,
      restDays: [],
      skipped: new Set<string>(),
      completed: new Set(['2027-01-01', '2027-01-03', '2027-01-04']),
    };
    expect(overallStreak([later], '2027-01-04', settings).records).toEqual(['2027-01-03']);
  });
});
