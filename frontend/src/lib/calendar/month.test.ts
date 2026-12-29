import { describe, expect, it } from 'vitest';
import type { GoalHistory } from '../time/types';
import { daySummary, monthDays } from './month';

const settings = { timeZone: 'Asia/Karachi', dayStartMinutes: 0, weekStartsOn: 1 };
const history: GoalHistory = {
  startsOn: '2027-01-02',
  endsOn: null,
  archivedOn: null,
  schedules: [{ effectiveFrom: '2027-01-02', effectiveTo: null, cadence: { type: 'daily' } }],
  pauses: [],
  restDays: [{ startsOn: '2027-01-04', endsOn: '2027-01-04', approvedAt: '2027-01-02T00:00:00Z' }],
  completed: new Set(['2027-01-02']),
  skipped: new Set(),
};

describe('calendar', () => {
  it('lays out a month from Monday', () => {
    const month = monthDays('2027-01-15', 1);
    expect(month.blanks).toBe(4); // 1 January 2027 is a Friday
    expect(month.days).toHaveLength(31);
  });

  it('summarises done, missed, rest and days before the goal', () => {
    const day = (date: string) => daySummary([{ history }], date, '2027-01-05', settings);
    expect(day('2027-01-01').items).toHaveLength(0);
    expect(day('2027-01-02')).toMatchObject({ due: 1, done: 1 });
    expect(day('2027-01-03').items[0]?.state).toBe('missed');
    expect(day('2027-01-04')).toMatchObject({ due: 0, rest: true });
  });
});
