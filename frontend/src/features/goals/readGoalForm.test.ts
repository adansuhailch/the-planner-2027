import { describe, expect, it } from 'vitest';
import { readGoalForm } from './readGoalForm';

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};

describe('readGoalForm', () => {
  it('stores duration targets in seconds', () => {
    const result = readGoalForm(
      form({ title: 'Code', mode: 'duration', cadence: 'daily', target: '30' }),
    );
    expect(result).toMatchObject({ goal: { target: 1800, unit: 'minutes' } });
  });

  it('names the field that needs fixing', () => {
    const base = { title: 'Gym', mode: 'completion' };
    expect(readGoalForm(form({ ...base, title: ' ' }))).toEqual({ error: 'title' });
    expect(readGoalForm(form({ ...base, cadence: 'weekdays' }))).toEqual({ error: 'weekdays' });
    expect(readGoalForm(form({ ...base, cadence: 'weekly', times: '8' }))).toEqual({
      error: 'times',
    });
  });
});
