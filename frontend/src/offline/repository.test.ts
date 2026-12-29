import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { TimeSettings } from '../lib/time/types';
import { createDb } from './db';
import { createRepository, type NewGoal } from './repository';

const settings: TimeSettings = { timeZone: 'Asia/Karachi', dayStartMinutes: 0, weekStartsOn: 1 };
const now = new Date('2027-01-02T08:00:00Z');
const today = '2027-01-02';
const reading: NewGoal = {
  title: 'Reading',
  trackingMode: 'quantity',
  cadence: { type: 'daily' },
  target: 16,
  unit: 'lines',
};

let count = 0;
const open = () => {
  const db = createDb(`test-${++count}`);
  return { db, repo: createRepository(db) };
};

describe('repository', () => {
  it('keeps data after the database is closed and reopened', async () => {
    const { db, repo } = open();
    await repo.createGoal(reading, settings, now);
    db.close();
    const again = createRepository(createDb(db.name));
    expect((await again.listGoals()).map((g) => g.title)).toEqual(['Reading']);
  });

  it('completes a goal when its entries reach the target, in one log per day', async () => {
    const { db, repo } = open();
    const goal = await repo.createGoal(reading, settings, now);
    const add = (value: number) =>
      repo.recordLog(goal.id, today, { type: 'add', value }, settings, now);
    expect((await add(10)).log.status).toBe('open');
    expect((await add(6)).log.status).toBe('completed');
    expect(await db.logs.count()).toBe(1);
    expect((await repo.loadHistory(goal.id)).completed.has(today)).toBe(true);
    expect(await db.events.count()).toBe(3);
  });

  it('completes a checklist only when every item is ticked', async () => {
    const { db, repo } = open();
    const goal = await repo.createGoal(
      {
        title: 'Two steps',
        trackingMode: 'checklist',
        cadence: { type: 'daily' },
        checklist: ['a', 'b'],
      },
      settings,
      now,
    );
    const [a, b] = await db.checklistTemplates.orderBy('id').sortBy('sortOrder');
    const tick = (templateItemId: string) =>
      repo.recordLog(goal.id, today, { type: 'tick', templateItemId, done: true }, settings, now);
    expect((await tick(a!.id)).log.status).toBe('open');
    expect((await tick(b!.id)).log.status).toBe('completed');
  });

  it('shows the day, and can undo an amount and a skip', async () => {
    const { repo } = open();
    const goal = await repo.createGoal(reading, settings, now);
    const change = (type: 'skip' | 'unskip' | 'undoAdd') =>
      repo.recordLog(goal.id, today, { type }, settings, now);
    await repo.recordLog(goal.id, today, { type: 'add', value: 16 }, settings, now);
    expect((await change('undoAdd')).total).toBe(0);
    await change('skip');
    expect((await repo.loadDay(today, settings))[0]).toMatchObject({ state: 'skipped', total: 0 });
    await change('unskip');
    expect((await repo.loadDay(today, settings))[0]?.state).toBe('pending');
  });

  it('changes a target from tomorrow, and can pause and delete', async () => {
    const { db, repo } = open();
    const goal = await repo.createGoal(reading, settings, now);
    await repo.editGoal(goal.id, { title: 'Read', target: 20 }, settings, now);
    expect((await repo.loadDay(today, settings))[0]?.target).toBe(16);
    expect((await repo.loadDay('2027-01-03', settings))[0]?.target).toBe(20);

    await repo.setPaused(goal.id, true, settings, now);
    expect(await repo.loadDay('2027-01-03', settings)).toHaveLength(0);
    await repo.setPaused(goal.id, false, settings, now);
    expect(await repo.loadDay('2027-01-03', settings)).toHaveLength(1);

    await repo.deleteGoal(goal.id, settings, now);
    expect(await repo.listGoals()).toHaveLength(0);
    expect(await db.goals.count()).toBe(1);
  });

  it('plans rest days ahead only, and shows a past day as missed', async () => {
    const { repo } = open();
    await repo.createGoal(reading, settings, now);
    await expect(repo.planRest(null, today, settings, now)).rejects.toThrow();
    await repo.planRest(null, '2027-01-03', settings, now);
    expect(await repo.loadDay('2027-01-03', settings)).toHaveLength(0);
    expect((await repo.loadDay(today, settings, '2027-01-04'))[0]?.state).toBe('missed');
    const [rest] = await repo.listRests(today);
    await repo.cancelRest(rest!.id, settings, now);
    expect(await repo.loadDay('2027-01-03', settings)).toHaveLength(1);
  });

  it('reuses a category and saves a goal’s look', async () => {
    const { db, repo } = open();
    const goal = await repo.createGoal({ ...reading, category: 'Study' }, settings, now);
    await repo.createGoal({ ...reading, category: 'study ' }, settings, now);
    expect(await db.categories.count()).toBe(1);
    const edit = { title: 'Read', target: 16, category: '', icon: 'book', colorToken: 'sky' };
    await repo.editGoal(goal.id, edit, settings, now);
    expect(await db.goals.get(goal.id)).toMatchObject({ categoryId: null, icon: 'book' });
  });

  it('changes how often a goal repeats from the next week', async () => {
    const { repo } = open();
    const goal = await repo.createGoal(reading, settings, now);
    const edit = { title: 'Reading', target: 16, cadence: { type: 'weekly', times: 3 } as const };
    await repo.editGoal(goal.id, edit, settings, now);
    // 2027-01-02 is a Saturday, so the next week starts on Monday the 4th.
    expect((await repo.loadDay('2027-01-03', settings))[0]?.period).toBeNull();
    expect((await repo.loadDay('2027-01-04', settings))[0]?.period?.required).toBe(3);
    await repo.editGoal(goal.id, { ...edit, cadence: { type: 'daily' } }, settings, now);
    expect((await repo.loadDay('2027-01-04', settings))[0]?.period).toBeNull();
  });

  it('applies a special day, flags a clash and keeps the normal goal', async () => {
    const { repo } = open();
    const goal = await repo.createGoal(reading, settings, now);
    const exam = { startsOn: '2027-01-03', endsOn: '2027-01-03', goalId: goal.id, active: true };
    const day = async () => (await repo.loadDay('2027-01-03', settings))[0]!;

    await repo.addSpecialDay({ ...exam, name: 'Exam', target: 5 }, settings, now);
    expect(await day()).toMatchObject({ target: 5, specialName: 'Exam' });
    await repo.addSpecialDay({ ...exam, name: 'Trip', target: 8 }, settings, now);
    const clash = await day();
    expect(clash.target).toBe(16);
    expect(clash.conflicts).toHaveLength(2);
    await repo.resolveConflict(goal.id, '2027-01-03', clash.conflicts[0]!.id, settings, now);
    expect((await day()).conflicts).toHaveLength(0);
    expect((await repo.loadDay('2027-01-04', settings))[0]?.target).toBe(16);
  });

  it('ignores a same-day attempt to make today easier', async () => {
    const { repo } = open();
    const goal = await repo.createGoal(reading, settings, now);
    const input = { name: 'Late', startsOn: today, endsOn: today, goalId: goal.id };
    await repo.addSpecialDay({ ...input, active: false, target: null }, settings, now);
    expect(await repo.loadDay(today, settings)).toHaveLength(1);
  });

  it('rejects bad input and future dates without saving anything', async () => {
    const { db, repo } = open();
    await expect(repo.createGoal({ ...reading, title: ' ' }, settings, now)).rejects.toThrow();
    expect(await db.goals.count()).toBe(0);
    const goal = await repo.createGoal(reading, settings, now);
    await expect(
      repo.recordLog(goal.id, '2027-01-03', { type: 'skip' }, settings, now),
    ).rejects.toThrow();
    expect(await db.logs.count()).toBe(0);
  });
});
