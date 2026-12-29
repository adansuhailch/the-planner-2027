import { useState, type FormEvent } from 'react';
import { messages } from '../../app/messages';
import { deviceSettings, repository } from '../../offline/planner';
import type { createRepository } from '../../offline/repository';
import { GoalBadge } from '../../components/GoalBadge';
import { LookFields } from './LookFields';
import { CadenceFields } from './CadenceFields';
import { readCadence } from './readGoalForm';
import styles from './GoalsScreen.module.css';

export type ManagedGoal = Awaited<
  ReturnType<ReturnType<typeof createRepository>['loadManaged']>
>[number];

const text = messages.manage;

export function GoalItem({ row }: { row: ManagedGoal }) {
  const { goal, schedule, paused, category } = row;
  const [view, setView] = useState<'buttons' | 'edit' | 'archive' | 'delete'>('buttons');
  const [failed, setFailed] = useState(false);
  const scale = goal.trackingMode === 'duration' ? 60 : 1;
  const target = schedule?.target ?? null;

  async function run(action: () => Promise<void>) {
    try {
      await action();
      setFailed(false);
      setView('buttons');
    } catch {
      setFailed(true);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = readCadence(data);
    if ('error' in result) return setFailed(true);
    const edit = {
      cadence: result.cadence,
      category: String(data.get('category')),
      icon: String(data.get('icon')),
      colorToken: String(data.get('colour')),
      title: String(data.get('title')),
      target: target === null ? null : Number(data.get('target')) * scale,
    };
    void run(() => repository.editGoal(goal.id, edit, deviceSettings(), new Date()));
  }

  const confirm = () =>
    run(() =>
      view === 'delete'
        ? repository.deleteGoal(goal.id, deviceSettings(), new Date())
        : repository.archiveGoal(goal.id, deviceSettings(), new Date()),
    );

  return (
    <li className={styles.item}>
      <span>
        <GoalBadge icon={goal.icon} colour={goal.colorToken} /> <strong>{goal.title}</strong>:{' '}
        {messages.goalForm.modes[goal.trackingMode]}
        {category ? `, ${category}` : ''}
        {goal.archivedOn ? ` (${text.archived})` : paused ? ` (${text.paused})` : ''}
      </span>
      {view === 'buttons' && (
        <div className={styles.actions}>
          {!goal.archivedOn && (
            <>
              <button onClick={() => setView('edit')}>{text.edit}</button>
              <button
                onClick={() =>
                  run(() => repository.setPaused(goal.id, !paused, deviceSettings(), new Date()))
                }
              >
                {paused ? text.resume : text.pause}
              </button>
              <button onClick={() => setView('archive')}>{text.archive}</button>
            </>
          )}
          <button onClick={() => setView('delete')}>{text.delete}</button>
        </div>
      )}
      {view === 'edit' && (
        <form className={styles.item} onSubmit={save}>
          <label>
            {text.title}
            <input name="title" defaultValue={goal.title} maxLength={100} required />
          </label>
          <LookFields icon={goal.icon} colour={goal.colorToken} category={category} />
          {target !== null && (
            <label>
              {text.target}
              <input name="target" type="number" step="any" defaultValue={target / scale} />
            </label>
          )}
          <CadenceFields initial={schedule?.cadence} />
          <p>{text.scheduleNote}</p>
          <div className={styles.actions}>
            <button type="submit">{text.save}</button>
            <button type="button" onClick={() => setView('buttons')}>
              {text.cancel}
            </button>
          </div>
        </form>
      )}
      {(view === 'archive' || view === 'delete') && (
        <div className={styles.actions}>
          <p>{view === 'delete' ? text.confirmDelete : text.confirmArchive}</p>
          <button onClick={confirm}>{text.yes}</button>
          <button onClick={() => setView('buttons')}>{text.cancel}</button>
        </div>
      )}
      {failed && <p role="alert">{text.error}</p>}
    </li>
  );
}
