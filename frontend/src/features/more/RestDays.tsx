import { liveQuery } from 'dexie';
import { useEffect, useState, type FormEvent } from 'react';
import { messages } from '../../app/messages';
import { addDays, plannerDate } from '../../lib/time/dates';
import type { Goal, RestDay } from '../../offline/db';
import { deviceSettings, repository } from '../../offline/planner';
import { DatePicker } from '../../components/DatePicker';
import styles from '../goals/GoalsScreen.module.css';

const text = messages.rest;

export function RestDays() {
  const [data, setData] = useState<{ goals: Goal[]; rests: RestDay[] }>({ goals: [], rests: [] });
  const [notice, setNotice] = useState('');
  const today = plannerDate(new Date(), deviceSettings());

  useEffect(() => {
    const subscription = liveQuery(async () => ({
      goals: await repository.listGoals(),
      rests: await repository.listRests(today),
    })).subscribe({ next: setData, error: () => setNotice(text.error) });
    return () => subscription.unsubscribe();
  }, [today]);

  async function run(action: () => Promise<void>, success: string) {
    try {
      await action();
      setNotice(success);
    } catch {
      setNotice(text.error);
    }
  }

  function plan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const goalId = String(form.get('goal')) || null;
    const date = String(form.get('date'));
    void run(() => repository.planRest(goalId, date, deviceSettings(), new Date()), text.saved);
  }

  const nameOf = (id: string | null) =>
    id === null ? text.all : (data.goals.find((goal) => goal.id === id)?.title ?? '');

  return (
    <details className={styles.card}>
      <summary>{text.heading}</summary>
      <p>{text.intro}</p>
      <form className={styles.item} onSubmit={plan}>
        <DatePicker label={text.date} name="date" min={addDays(today, 1)} />
        <label>
          {text.goal}
          <select name="goal">
            <option value="">{text.all}</option>
            {data.goals
              .filter((goal) => !goal.archivedOn)
              .map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.title}
                </option>
              ))}
          </select>
        </label>
        <button type="submit">{text.add}</button>
      </form>
      <p role="status">{notice}</p>
      {data.rests.length === 0 && <p>{text.none}</p>}
      <ul>
        {data.rests.map((rest) => (
          <li key={rest.id} className={styles.item}>
            {rest.startsOn}: {nameOf(rest.goalId)}
            <button
              onClick={() =>
                run(() => repository.cancelRest(rest.id, deviceSettings(), new Date()), '')
              }
            >
              {text.remove}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
