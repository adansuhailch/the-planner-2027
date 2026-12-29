import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { messages } from '../../app/messages';
import { plannerDate } from '../../lib/time/dates';
import { loadProgress, unlockBadges } from '../../offline/progress';
import { db, deviceSettings, repository } from '../../offline/planner';
import type { LogChange } from '../../offline/repository';
import { GoalCard, type DayRow } from './GoalCard';
import { Note } from './Note';
import { Tasks } from './Tasks';
import styles from './TodayScreen.module.css';

const text = messages.today;
const currentDate = () => plannerDate(new Date(), deviceSettings());

export function TodayScreen() {
  const [today, setToday] = useState(currentDate);
  const [picked, setPicked] = useState(
    // The calendar can ask for a particular day.
    (useLocation().state as { date?: string } | null)?.date ?? '',
  );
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

  const [streaks, setStreaks] = useState<Record<string, string>>({});
  const [badge, setBadge] = useState('');

  // Recounted whenever today's records change. Saving never waits for this.
  useEffect(() => {
    const query = liveQuery(() => loadProgress(db, repository, deviceSettings(), new Date()));
    const subscription = query.subscribe(({ goals }) => {
      setStreaks(
        Object.fromEntries(
          goals.map(({ goal, streak }) => [
            goal.id,
            messages.streaks.count(streak.current, streak.unit),
          ]),
        ),
      );
    });
    return () => subscription.unsubscribe();
  }, [today]);

  async function change(goalId: string, logChange: LogChange) {
    try {
      await repository.recordLog(goalId, date, logChange, deviceSettings(), new Date());
      setFailed(false);
      const [first] = await unlockBadges(db, repository, deviceSettings(), new Date());
      if (first) {
        const key = first.split(':')[0] as keyof typeof messages.streaks.names;
        setBadge(messages.streaks.names[key][0]!);
      }
    } catch {
      setFailed(true);
    }
  }

  async function resolve(goalId: string, overrideId: string) {
    try {
      await repository.resolveConflict(goalId, date, overrideId, deviceSettings(), new Date());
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
      {badge && (
        <p role="status" className={styles.award}>
          <strong>{messages.streaks.newBadge(badge)}</strong>{' '}
          <button className={styles.picker} onClick={() => setBadge('')}>
            {messages.streaks.close}
          </button>
        </p>
      )}
      {failed && <p role="alert">{text.saveError}</p>}
      {rows.length === 0 && <p>{text.empty}</p>}
      <ul className={styles.list}>
        {rows.map((row) => (
          <GoalCard
            key={row.goal.id}
            row={row}
            streak={streaks[row.goal.id]}
            onChange={(c) => change(row.goal.id, c)}
            onResolve={(id) => resolve(row.goal.id, id)}
          />
        ))}
      </ul>
      <Tasks date={date} today={today} />
      <Note key={date} date={date} />
    </>
  );
}
