import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { messages } from '../../app/messages';
import { plannerDate } from '../../lib/time/dates';
import { deviceSettings, repository } from '../../offline/planner';
import type { LogChange } from '../../offline/repository';
import { GoalCard, type DayRow } from './GoalCard';
import styles from './TodayScreen.module.css';

const text = messages.today;
const currentDate = () => plannerDate(new Date(), deviceSettings());

export function TodayScreen() {
  const [today, setToday] = useState(currentDate);
  const [picked, setPicked] = useState('');
  const date = picked && picked < today ? picked : today;
  const [rows, setRows] = useState<DayRow[] | 'error'>();
  const [failed, setFailed] = useState(false);

  // Move to the new day if the app stays open past midnight.
  useEffect(() => {
    const timer = setInterval(() => setToday(currentDate()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const query = liveQuery(() => repository.loadDay(date, deviceSettings(), today));
    const subscription = query.subscribe({ next: setRows, error: () => setRows('error') });
    return () => subscription.unsubscribe();
  }, [date, today]);

  async function change(goalId: string, logChange: LogChange) {
    try {
      await repository.recordLog(goalId, date, logChange, deviceSettings(), new Date());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  if (rows === undefined) return <p>{text.loading}</p>;
  if (rows === 'error') return <p role="alert">{text.error}</p>;

  // Only daily and weekday goals count towards today (PRD FR-01).
  const daily = rows.filter((row) => row.period === null);
  const done = daily.filter((row) => row.state === 'completed').length;

  return (
    <>
      <p className={styles.date}>
        {new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { dateStyle: 'full' })}
      </p>
      <label>
        {text.pickDate}{' '}
        <input
          className={styles.picker}
          type="date"
          value={date}
          max={today}
          onChange={(e) => setPicked(e.target.value)}
        />
      </label>
      {date !== today && (
        <button className={styles.picker} onClick={() => setPicked('')}>
          {text.backToToday}
        </button>
      )}
      {daily.length > 0 && (
        <div>
          <p role="status">{text.count(done, daily.length)}</p>
          <div className={styles.stamps} aria-hidden="true">
            {daily.map((row, index) => (
              <span key={row.goal.id} className={index < done ? styles.stamped : styles.stamp} />
            ))}
          </div>
        </div>
      )}
      {failed && <p role="alert">{text.saveError}</p>}
      {rows.length === 0 && <p>{text.empty}</p>}
      <ul className={styles.list}>
        {rows.map((row) => (
          <GoalCard key={row.goal.id} row={row} onChange={(c) => change(row.goal.id, c)} />
        ))}
      </ul>
    </>
  );
}
