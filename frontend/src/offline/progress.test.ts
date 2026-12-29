import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { createBackup, readBackup } from './backup';
import { createDb } from './db';
import { loadProgress, unlockBadges } from './progress';
import { createRepository } from './repository';

const settings = { timeZone: 'Asia/Karachi', dayStartMinutes: 0, weekStartsOn: 1 };
const now = new Date('2027-01-02T08:00:00Z');

describe('badges', () => {
  it('keeps existing goals when the database is upgraded', async () => {
    const old = new Dexie('upgrade');
    old.version(1).stores({ goals: 'id' });
    await old.table('goals').add({ id: 'mine', title: 'Kept' });
    old.close();
    const db = createDb('upgrade');
    expect((await db.goals.get('mine'))?.title).toBe('Kept');
    expect(await db.achievements.count()).toBe(0);
  });

  it('unlocks once and stays after the completion is undone', async () => {
    const db = createDb('badges');
    const repo = createRepository(db);
    const goal = await repo.createGoal(
      { title: 'Walk', trackingMode: 'completion', cadence: { type: 'daily' } },
      settings,
      now,
    );
    const done = (value: boolean) =>
      repo.recordLog(goal.id, '2027-01-02', { type: 'done', done: value }, settings, now);
    await done(true);
    expect(await unlockBadges(db, repo, settings, now)).toEqual(['first-step']);
    expect((await loadProgress(db, repo, settings, now)).overall.current).toBe(1);
    await done(false);
    expect(await unlockBadges(db, repo, settings, now)).toEqual([]);
    expect(await db.achievements.count()).toBe(1);
  });

  it('still reads a backup made before badges existed', async () => {
    const backup = await createBackup(createDb('old'), now);
    delete (backup.data as Partial<typeof backup.data>).achievements;
    expect(readBackup(JSON.stringify(backup)).data.achievements).toEqual([]);
  });
});
