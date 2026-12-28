import { describe, expect, it } from 'vitest';
import { plannerDate, periodOf } from './dates';
import { dayState, editStartsOn, periodState } from './goalState';
import type { GoalHistory, TimeSettings } from './types';

const karachi: TimeSettings = { timeZone: 'Asia/Karachi', dayStartMinutes: 0, weekStartsOn: 1 };

const goal = (extra: Partial<GoalHistory> = {}): GoalHistory => ({
  startsOn: '2027-01-01',
  endsOn: null,
  archivedOn: null,
  schedules: [{ effectiveFrom: '2027-01-01', effectiveTo: null, cadence: { type: 'daily' } }],
  pauses: [],
  restDays: [],
  completed: new Set(),
  skipped: new Set(),
  ...extra,
});

describe('planner date', () => {
  it('uses the local date, not the UTC date', () => {
    expect(plannerDate(new Date('2027-01-01T20:00:00Z'), karachi)).toBe('2027-01-02');
  });

  it('counts time before the day start as the previous day', () => {
    const late = { ...karachi, dayStartMinutes: 180 };
    expect(plannerDate(new Date('2027-01-01T21:59:00Z'), late)).toBe('2027-01-01');
    expect(plannerDate(new Date('2027-01-01T22:00:00Z'), late)).toBe('2027-01-02');
  });

  it('handles the daylight saving jump', () => {
    const newYork = { ...karachi, timeZone: 'America/New_York', dayStartMinutes: 180 };
    expect(plannerDate(new Date('2027-03-14T06:59:00Z'), newYork)).toBe('2027-03-13');
    expect(plannerDate(new Date('2027-03-14T07:00:00Z'), newYork)).toBe('2027-03-14');
  });

  it('finds weeks and months', () => {
    expect(periodOf('2027-01-03', 'weekly', 1)).toEqual({ start: '2026-12-28', end: '2027-01-03' });
    expect(periodOf('2028-02-10', 'monthly', 1).end).toBe('2028-02-29');
  });
});

describe('goal state', () => {
  const state = (g: GoalHistory, date = '2027-01-05') => dayState(g, date, '2027-01-06', karachi);

  it('tells completed, skipped, missed and pending apart', () => {
    expect(state(goal({ completed: new Set(['2027-01-05']) }))).toBe('completed');
    expect(state(goal({ skipped: new Set(['2027-01-05']) }))).toBe('skipped');
    expect(state(goal())).toBe('missed');
    expect(state(goal(), '2027-01-06')).toBe('pending');
  });

  it('protects a rest day only when planned before the day', () => {
    const rest = (approvedAt: string) =>
      goal({ restDays: [{ startsOn: '2027-01-05', endsOn: '2027-01-05', approvedAt }] });
    expect(state(rest('2027-01-04T10:00:00Z'))).toBe('rest');
    expect(state(rest('2027-01-05T10:00:00Z'))).toBe('missed');
  });

  it('ignores weekdays that are not selected', () => {
    const mondays = goal({
      schedules: [
        {
          effectiveFrom: '2027-01-01',
          effectiveTo: null,
          cadence: { type: 'weekdays', weekdays: [1] },
        },
      ],
    });
    expect(state(mondays)).toBe('notScheduled');
  });

  it('requires no more days than are available in a week', () => {
    const weekly = goal({
      schedules: [
        {
          effectiveFrom: '2027-01-01',
          effectiveTo: null,
          cadence: { type: 'weekly', times: 5 },
        },
      ],
      completed: new Set(['2027-01-01', '2027-01-02', '2027-01-03']),
    });
    // The goal started on Friday, so its first week has only three days.
    expect(periodState(weekly, '2027-01-01', '2027-01-06', karachi)).toMatchObject({
      required: 3,
      status: 'success',
    });
  });

  it('delays schedule edits to the next day or period', () => {
    expect(editStartsOn('2027-01-06', 'daily', 1)).toBe('2027-01-07');
    expect(editStartsOn('2027-01-06', 'weekly', 1)).toBe('2027-01-11');
  });
});
