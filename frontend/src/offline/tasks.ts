import { v4 as uuid } from 'uuid';
import type { PlannerDate } from '../lib/time/types';
import type { PlannerDb, Task } from './db';

export type TaskInput = {
  title: string;
  description: string;
  dueDate: PlannerDate | null;
  scheduledTime: string | null; // 'HH:mm', local clock time
  priority: Task['priority'];
};

/** Which tasks belong on the screen for `date`. */
export function tasksFor(tasks: Task[], date: PlannerDate, today: PlannerDate) {
  const alive = tasks.filter((t) => !t.deletedAt);
  const isToday = date === today;
  const shown = alive.filter((t) =>
    t.completedOn
      ? t.completedOn === date
      : t.dueDate === date || (isToday && (!t.dueDate || t.dueDate < date)),
  );
  const upcoming = isToday
    ? alive.filter((t) => !t.completedOn && t.dueDate && t.dueDate > date)
    : [];
  const order = (a: Task, b: Task) =>
    `${a.dueDate ?? '9999'}${a.scheduledTime ?? '99'}`.localeCompare(
      `${b.dueDate ?? '9999'}${b.scheduledTime ?? '99'}`,
    );
  return { shown: shown.sort(order), upcoming: upcoming.sort(order) };
}

export function createTasks(db: PlannerDb) {
  // Private text is left out of the audit trail on purpose.
  const audit = (now: Date, entityType: string, entityId: string, action: string) =>
    db.events.add({
      id: uuid(),
      entityType,
      entityId,
      localDate: null,
      action,
      before: null,
      after: null,
      occurredAt: now.toISOString(),
    });

  async function saveTask(input: TaskInput, now: Date, id?: string) {
    const title = input.title.trim();
    if (!title || title.length > 120) throw new Error('Title needs 1 to 120 characters');
    const time = now.toISOString();
    await db.transaction('rw', [db.tasks, db.events], async () => {
      const old = id ? await db.tasks.get(id) : undefined;
      const task: Task = {
        ...(old ?? { id: uuid(), createdAt: time, completedOn: null, deletedAt: null, version: 0 }),
        ...input,
        title,
        updatedAt: time,
      };
      task.version += 1;
      await db.tasks.put(task);
      await audit(now, 'task', task.id, old ? 'edit' : 'create');
    });
  }

  async function changeTask(id: string, change: Partial<Task>, action: string, now: Date) {
    await db.transaction('rw', [db.tasks, db.events], async () => {
      const task = await db.tasks.get(id);
      if (!task) throw new Error('Task not found');
      await db.tasks.put({
        ...task,
        ...change,
        version: task.version + 1,
        updatedAt: now.toISOString(),
      });
      await audit(now, 'task', id, action);
    });
  }

  /** One note per date: the date is its ID. */
  async function saveNote(date: PlannerDate, content: string, now: Date) {
    if (content.length > 10_000) throw new Error('Note is too long');
    const time = now.toISOString();
    await db.transaction('rw', [db.notes, db.events], async () => {
      const old = await db.notes.get(date);
      await db.notes.put({
        id: date,
        content,
        createdAt: old?.createdAt ?? time,
        updatedAt: time,
        version: (old?.version ?? 0) + 1,
        deletedAt: null,
      });
      await audit(now, 'note', date, old ? 'edit' : 'create');
    });
  }

  return {
    saveTask,
    saveNote,
    complete: (id: string, on: PlannerDate | null, now: Date) =>
      changeTask(id, { completedOn: on }, on ? 'complete' : 'reopen', now),
    remove: (id: string, now: Date) =>
      changeTask(id, { deletedAt: now.toISOString() }, 'delete', now),
  };
}
