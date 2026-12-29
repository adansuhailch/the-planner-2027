import { liveQuery } from 'dexie';
import { useEffect, useState, type FormEvent } from 'react';
import { messages } from '../../app/messages';
import { plannerDate } from '../../lib/time/dates';
import type { Goal, SpecialDay } from '../../offline/db';
import { deviceSettings, repository } from '../../offline/planner';
import styles from '../goals/GoalsScreen.module.css';

const text = messages.special;

export function SpecialDays() {
  const [data, setData] = useState<{ goals: Goal[]; days: SpecialDay[] }>({ goals: [], days: [] });
  const [change, setChange] = useState('target');
  const [goalId, setGoalId] = useState('');
  const [notice, setNotice] = useState('');
  const today = plannerDate(new Date(), deviceSettings());
  const goals = data.goals.filter((g) => !g.archivedOn);
  const goal = goals.find((g) => g.id === goalId) ?? goals[0];
  const hasTarget = goal?.trackingMode === 'quantity' || goal?.trackingMode === 'duration';
  const kind = change === 'target' && !hasTarget ? 'off' : change;

  useEffect(() => {
    const subscription = liveQuery(async () => ({
      goals: await repository.listGoals(),
      days: await repository.listSpecialDays(today),
    })).subscribe({ next: setData, error: () => setNotice(text.error) });
    return () => subscription.unsubscribe();
  }, [today]);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!goal) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const from = String(values.get('from'));
    const scale = goal.trackingMode === 'duration' ? 60 : 1;
    try {
      await repository.addSpecialDay(
        {
          name: String(values.get('name')),
          startsOn: from,
          endsOn: String(values.get('to') || from),
          goalId: goal.id,
          active: kind !== 'off',
          target: kind === 'target' ? Number(values.get('target')) * scale : null,
        },
        deviceSettings(),
        new Date(),
      );
      form.reset();
      setNotice(text.saved);
    } catch {
      setNotice(text.error);
    }
  }

  return (
    <section className={styles.card}>
      <h2>{text.heading}</h2>
      <p>{text.intro}</p>
      {goal && (
        <form className={styles.item} onSubmit={add}>
          <label>
            {text.name}
            <input name="name" maxLength={100} required />
          </label>
          <label>
            {text.from}
            <input name="from" type="date" min={today} required />
          </label>
          <label>
            {text.to}
            <input name="to" type="date" min={today} />
          </label>
          <label>
            {text.goal}
            <select value={goal.id} onChange={(e) => setGoalId(e.target.value)}>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            {text.change}
            <select value={kind} onChange={(e) => setChange(e.target.value)}>
              {Object.entries(text.changes)
                .filter(([key]) => key !== 'target' || hasTarget)
                .map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
          {kind === 'target' && (
            <label>
              {text.target}
              <input name="target" type="number" min="0" step="any" required />
            </label>
          )}
          <button type="submit">{text.add}</button>
        </form>
      )}
      <p role="status">{notice}</p>
      <ul>
        {data.days.map((day) => (
          <li key={day.id} className={styles.item}>
            {day.name}: {day.startsOn} – {day.endsOn}
            {day.startsOn > today && (
              <button
                onClick={() =>
                  repository
                    .removeSpecialDay(day.id, deviceSettings(), new Date())
                    .catch(() => setNotice(text.error))
                }
              >
                {text.remove}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
