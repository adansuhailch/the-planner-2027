import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createDb } from './db';
import { createTasks, tasksFor, type TaskInput } from './tasks';

const now = new Date('2027-01-02T08:00:00Z');
const input: TaskInput = {
  title: 'Pay fee',
  description: '',
  dueDate: '2027-01-01',
  scheduledTime: null,
  priority: 'medium',
};

describe('tasks and notes', () => {
  it('carries an overdue task to today, then keeps it on the day it was done', async () => {
    const db = createDb('tasks');
    const tasks = createTasks(db);
    await tasks.saveTask(input, now);
    const list = async (date: string) =>
      tasksFor(await db.tasks.toArray(), date, '2027-01-02').shown;
    const [task] = await list('2027-01-02');
    await tasks.complete(task!.id, '2027-01-02', now);
    expect(await list('2027-01-02')).toHaveLength(1);
    expect(await list('2027-01-01')).toHaveLength(0);
  });

  it('keeps one note per day and leaves its text out of the audit trail', async () => {
    const db = createDb('notes');
    const tasks = createTasks(db);
    await tasks.saveNote('2027-01-02', 'first', now);
    await tasks.saveNote('2027-01-02', 'secret', now);
    expect(await db.notes.count()).toBe(1);
    expect(JSON.stringify(await db.events.toArray())).not.toContain('secret');
  });
});
