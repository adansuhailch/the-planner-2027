import { liveQuery } from 'dexie';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { messages } from '../../app/messages';
import { plannerDate } from '../../lib/time/dates';
import { loadProgress, unlockBadges } from '../../offline/progress';
import { db, deviceSettings, repository } from '../../offline/planner';
import type { LogChange } from '../../offline/repository';
import { startTimer, type Timer } from '../../lib/timer/timer';
import { FocusTimer, loadTimer, storeTimer } from './FocusTimer';
import { GoalCard, type DayRow } from './GoalCard';
import { Note } from './Note';
import { Tasks } from './Tasks';
import { Celebration, type Party } from '../../components/Celebration';
import { DatePicker } from '../../components/DatePicker';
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
  const [parties, setParties] = useState<Party[]>([]);
  const overall = useRef<number>(undefined); // streak before the latest change
  const celebrated = useRef(''); // so undo and redo does not replay it

  // Recounted whenever today's records change. Saving never waits for this.
  useEffect(() => {
    const query = liveQuery(() => loadProgress(db, repository, deviceSettings(), new Date()));
    const subscription = query.subscribe(({ goals, overall: current }) => {
      overall.current = current.current;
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

  // Runs after saving, so a problem here never loses or delays the record.
  async function celebrate(before: number | undefined) {
    try {
      const fresh = await unlockBadges(db, repository, deviceSettings(), new Date());
      const progress = await loadProgress(db, repository, deviceSettings(), new Date());
      const next: Party[] = [];
      const days = progress.overall.current;
      if (date === today && before !== undefined && days > before && celebrated.current !== date) {
        celebrated.current = date;
        next.push({ kind: 'streak', days });
      }
      for (const id of fresh) {
        const key = id.split(':')[0] as keyof typeof messages.streaks.names;
        next.push({ kind: 'badge', name: messages.streaks.names[key][0]! });
      }
      if (next.length) setParties((queue) => [...queue, ...next]);
    } catch {
      // Badges are worked out again when Progress is opened.
    }
  }

  async function change(goalId: string, logChange: LogChange) {
    try {
      const before = overall.current;
      await repository.recordLog(goalId, date, logChange, deviceSettings(), new Date());
      setFailed(false);
      void celebrate(before);
    } catch {
      setFailed(true);
    }
  }

  // One timer at a time. It is remembered if the app is closed.
  const [timer, setTimer] = useState(loadTimer);
  const [showTimer, setShowTimer] = useState(false);
  const keep = (next: Timer | null) => {
    storeTimer(next);
    setTimer(next);
  };

  function focus(goalId: string) {
    if (!timer) keep(startTimer(goalId, date));
    setShowTimer(true);
  }

  async function saveTimer(seconds: number) {
    if (!timer) return;
    try {
      const before = overall.current;
      const change = { type: 'add', value: seconds } as const;
      await repository.recordLog(timer.goalId, timer.date, change, deviceSettings(), new Date());
      keep(null);
      setShowTimer(false);
      setFailed(false);
      void celebrate(before);
    } catch {
      setShowTimer(false);
      setFailed(true); // the timer is kept, so nothing is lost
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

  const timed = rows.find((row) => row.goal.id === timer?.goalId);

  return (
    <>
      {timer && showTimer && (
        <FocusTimer
          title={timed?.goal.title ?? messages.timer.open}
          timer={timer}
          done={timed?.total ?? 0}
          target={timed?.target ?? 1}
          onChange={keep}
          onSave={saveTimer}
          onDiscard={() => {
            keep(null);
            setShowTimer(false);
          }}
          onHide={() => setShowTimer(false)}
        />
      )}
      <p className={styles.date}>
        {new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { dateStyle: 'full' })}
      </p>
      <DatePicker label={text.pickDate} value={date} max={today} onChange={setPicked} />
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
      {parties[0] && (
        <Celebration
          key={JSON.stringify(parties[0])}
          party={parties[0]}
          onClose={() => setParties((queue) => queue.slice(1))}
        />
      )}
      {failed && <p role="alert">{text.saveError}</p>}
      {rows.length === 0 && <p>{text.empty}</p>}
      <ul className={styles.list}>
        {rows.map((row) => (
          <GoalCard
            key={row.goal.id}
            row={row}
            timing={timer?.goalId === row.goal.id}
            onFocus={!timer || timer.goalId === row.goal.id ? () => focus(row.goal.id) : undefined}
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
