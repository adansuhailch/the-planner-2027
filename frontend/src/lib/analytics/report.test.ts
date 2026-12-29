import { describe, expect, it } from 'vitest';
import { buildReport, rangeOf, type ReportGoal } from './report';

const settings = { timeZone: 'Asia/Karachi', dayStartMinutes: 0, weekStartsOn: 1 };
const goal: ReportGoal = {
  id: 'a',
  title: 'Read',
  entries: [
    { date: '2027-01-04', value: 10, unit: 'lines' },
    { date: '2027-01-06', value: 6, unit: 'lines' },
  ],
  history: {
    startsOn: '2027-01-04',
    endsOn: null,
    archivedOn: null,
    schedules: [{ effectiveFrom: '2027-01-04', effectiveTo: null, cadence: { type: 'daily' } }],
    pauses: [],
    restDays: [
      { startsOn: '2027-01-05', endsOn: '2027-01-05', approvedAt: '2027-01-04T00:00:00Z' },
    ],
    completed: new Set(['2027-01-04', '2027-01-06', '2027-01-07', '2027-01-08']),
    skipped: new Set(['2027-01-09']),
  },
};

describe('report', () => {
  it('matches the PRD example: 4 completed, 1 skipped, 1 missed and 1 rest is 67%', () => {
    const week = rangeOf('week', '2027-01-06', 1);
    const report = buildReport([goal], week, '2027-01-11', settings);
    expect(report).toMatchObject({ required: 6, completed: 4, skipped: 1, missed: 1, rate: 67 });
    expect(report.totals).toEqual([{ unit: 'lines', total: 16, average: 8 }]);
  });

  it('shows no rate before any day has ended', () => {
    const today = rangeOf('day', '2027-01-04', 1);
    expect(buildReport([goal], today, '2027-01-04', settings).rate).toBeNull();
  });
});
