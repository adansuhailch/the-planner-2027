import { liveQuery } from 'dexie';
import { useEffect, useState, type FormEvent } from 'react';
import { messages } from '../../app/messages';
import { plannerDate } from '../../lib/time/dates';
import type { TrackingMode } from '../../offline/db';
import { deviceSettings, repository } from '../../offline/planner';
import { LookFields } from './LookFields';
import { CadenceFields } from './CadenceFields';
import { GoalItem, type ManagedGoal } from './GoalItem';
import { readGoalForm } from './readGoalForm';
import styles from './GoalsScreen.module.css';

const text = messages.goalForm;

export function GoalsScreen() {
  const [goals, setGoals] = useState<ManagedGoal[] | 'error'>();
  const [mode, setMode] = useState<TrackingMode>('completion');
  const [formCount, setFormCount] = useState(0);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  // liveQuery re-runs the query whenever the saved goals change.
  useEffect(() => {
    const subscription = liveQuery(() =>
      repository.loadManaged(plannerDate(new Date(), deviceSettings())),
    ).subscribe({
      next: setGoals,
      error: () => setGoals('error'),
    });
    return () => subscription.unsubscribe();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = readGoalForm(new FormData(form));
    if ('error' in result) return setNotice(text.errors[result.error]);
    setSaving(true);
    try {
      await repository.createGoal(result.goal, deviceSettings(), new Date());
      form.reset();
      setMode('completion');
      setFormCount((n) => n + 1);
      setNotice(text.saved);
    } catch {
      setNotice(text.errors.save);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <details
        className={styles.card}
        open={Array.isArray(goals) && goals.length === 0 ? true : undefined}
      >
        <summary>{text.heading}</summary>
        <form className={styles.item} onSubmit={save} noValidate>
          <label>
            {text.title}
            <input name="title" maxLength={100} />
          </label>
          <LookFields />
          <label>
            {text.mode}
            <select
              name="mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as TrackingMode)}
            >
              {Object.entries(text.modes).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {(mode === 'quantity' || mode === 'duration') && (
            <label>
              {mode === 'duration' ? text.minutes : text.target}
              <input name="target" type="number" min="0" step="any" />
            </label>
          )}
          {mode === 'quantity' && (
            <label>
              {text.unit}
              <input name="unit" maxLength={24} />
            </label>
          )}
          {mode === 'checklist' && (
            <label>
              {text.items}
              <textarea name="items" rows={4} />
            </label>
          )}
          <CadenceFields key={formCount} />
          <button type="submit" disabled={saving}>
            {text.submit}
          </button>
          <p role="status">{notice}</p>
        </form>
      </details>

      <section className={styles.card}>
        <h2>{messages.goalList.heading}</h2>
        {goals === undefined && <p>{messages.goalList.loading}</p>}
        {goals === 'error' && <p role="alert">{messages.goalList.error}</p>}
        {Array.isArray(goals) && goals.length === 0 && <p>{messages.goalList.empty}</p>}
        {Array.isArray(goals) && (
          <ul>
            {goals.map((row) => (
              <GoalItem key={row.goal.id} row={row} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
