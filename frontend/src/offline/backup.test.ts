import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createBackup, readBackup, restoreBackup } from './backup';
import { createDb } from './db';
import { createRepository } from './repository';

const settings = { timeZone: 'Asia/Karachi', dayStartMinutes: 0, weekStartsOn: 1 };
const now = new Date('2027-01-02T08:00:00Z');

async function filled(name: string) {
  const db = createDb(name);
  await createRepository(db).createGoal(
    { title: 'Walk', trackingMode: 'completion', cadence: { type: 'daily' } },
    settings,
    now,
  );
  return db;
}

describe('backup', () => {
  it('restores the same data on a clean install', async () => {
    const backup = await createBackup(await filled('source'), now);
    const clean = createDb('clean');
    await restoreBackup(clean, readBackup(JSON.stringify(backup)));
    expect((await createBackup(clean, now)).data).toEqual(backup.data);
  });

  it('rejects a damaged file', async () => {
    const backup = await createBackup(await filled('damaged'), now);
    delete backup.data.goals[0]!.title;
    expect(() => readBackup(JSON.stringify(backup))).toThrow();
    expect(() => readBackup('{}')).toThrow();
  });

  it('keeps the old data when a restore fails part way', async () => {
    const db = await filled('rollback');
    const backup = await createBackup(db, now);
    backup.data.events.push({ ...backup.data.events[0]! }); // duplicate ID
    await expect(restoreBackup(db, backup)).rejects.toThrow();
    expect(await db.goals.count()).toBe(1);
    expect(await db.events.count()).toBe(1);
  });
});
