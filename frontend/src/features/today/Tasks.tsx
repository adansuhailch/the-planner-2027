import { liveQuery } from 'dexie';
import { useEffect, useState, type FormEvent } from 'react';
import { messages } from '../../app/messages';
import type { PlannerDate } from '../../lib/time/types';
import type { Task } from '../../offline/db';
import { db, taskStore } from '../../offline/planner';
import { tasksFor } from '../../offline/tasks';
import { DatePicker } from '../../components/DatePicker';
import { TimePicker } from '../../components/TimePicker';
import styles from './TodayScreen.module.css';

const text = messages.tasks;

export function Tasks({ date, today }: { date: PlannerDate; today: PlannerDate }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [editing, setEditing] = useState<Task>();
  const [removing, setRemoving] = useState('');
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(0);

  useEffect(() => {
    const subscription = liveQuery(() => db.tasks.toArray()).subscribe({
      next: setTasks,
      error: () => setFailed(true),
    });
    return () => subscription.unsubscribe();
  }, []);

  async function run(action: () => Promise<void>) {
    try {
      await action();
      setFailed(false);
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? '');
    const input = {
      title: value('title'),
      description: value('description').trim(),
      dueDate: value('due') || null,
      scheduledTime: value('time') || null,
      priority: value('priority') as Task['priority'],
    };
    if (await run(() => taskStore.saveTask(input, new Date(), editing?.id))) {
      setEditing(undefined);
      setSaved((n) => n + 1); // clears the form
    }
  }

  const { shown, upcoming } = tasksFor(tasks, date, today);
  const item = (task: Task) => (
    <li key={task.id} className={styles.stack}>
      <label className={styles.row}>
        <input
          type="checkbox"
          checked={task.completedOn !== null}
          onChange={(e) =>
            run(() => taskStore.complete(task.id, e.target.checked ? date : null, new Date()))
          }
        />
        <strong>{task.title}</strong>
      </label>
      <p>
        {[
          task.dueDate &&
            new Date(`${task.dueDate}T12:00:00`).toLocaleDateString(undefined, {
              dateStyle: 'medium',
            }),
          task.scheduledTime &&
            new Date(`2027-01-01T${task.scheduledTime}`).toLocaleTimeString(undefined, {
              hour: 'numeric',
              minute: '2-digit',
            }),
          text.priorities[task.priority],
        ]
          .filter(Boolean)
          .join(', ')}
      </p>
      {task.description && <p>{task.description}</p>}
      <div className={styles.row}>
        <button onClick={() => setEditing(task)}>{text.edit}</button>
        {removing === task.id ? (
          <>
            <span>{text.confirm}</span>
            <button onClick={() => run(() => taskStore.remove(task.id, new Date()))}>
              {text.remove}
            </button>
            <button onClick={() => setRemoving('')}>{text.cancel}</button>
          </>
        ) : (
          <button onClick={() => setRemoving(task.id)}>{text.remove}</button>
        )}
      </div>
    </li>
  );

  return (
    <section className={`${styles.card} ${styles.section}`}>
      <h2>{text.heading}</h2>
      {shown.length === 0 && <p>{text.none}</p>}
      <ul className={styles.list}>{shown.map(item)}</ul>
      {upcoming.length > 0 && (
        <details>
          <summary>
            {text.upcoming} ({upcoming.length})
          </summary>
          <ul className={styles.list}>{upcoming.map(item)}</ul>
        </details>
      )}
      <details className={styles.fold} open={editing ? true : undefined}>
        <summary>{editing ? text.edit : text.add}</summary>
        <form key={`${editing?.id}-${saved}-${date}`} className={styles.stack} onSubmit={save}>
          <label className={styles.stack}>
            {text.title}
            <input name="title" maxLength={120} defaultValue={editing?.title} required />
          </label>
          <label className={styles.stack}>
            {text.description}
            <textarea name="description" maxLength={2000} defaultValue={editing?.description} />
          </label>
          <DatePicker
            label={text.due}
            name="due"
            defaultValue={editing ? (editing.dueDate ?? '') : date}
          />
          <TimePicker label={text.time} name="time" defaultValue={editing?.scheduledTime ?? ''} />
          <label className={styles.stack}>
            {text.priority}
            <select name="priority" defaultValue={editing?.priority ?? 'medium'}>
              {Object.entries(text.priorities).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div className={styles.row}>
            <button type="submit">{editing ? text.save : text.add}</button>
            {editing && (
              <button type="button" onClick={() => setEditing(undefined)}>
                {text.cancel}
              </button>
            )}
          </div>
        </form>
      </details>
      {failed && <p role="alert">{text.error}</p>}
    </section>
  );
}
