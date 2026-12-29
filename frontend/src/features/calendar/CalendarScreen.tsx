import { ChevronLeft, ChevronRight } from 'lucide-react';
import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { messages } from '../../app/messages';
import { daySummary, monthDays } from '../../lib/calendar/month';
import { addDays, plannerDate } from '../../lib/time/dates';
import { loadProgress } from '../../offline/progress';
import { db, deviceSettings, repository } from '../../offline/planner';
import styles from './CalendarScreen.module.css';

const text = messages.calendar;
type Goals = Awaited<ReturnType<typeof loadProgress>>['goals'];

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(undefined, options);

export function CalendarScreen() {
  const settings = deviceSettings();
  const today = plannerDate(new Date(), settings);
  const [shown, setShown] = useState(today);
  const [selected, setSelected] = useState(today);
  const [goals, setGoals] = useState<Goals | 'error'>();

  useEffect(() => {
    const query = liveQuery(() => loadProgress(db, repository, deviceSettings(), new Date()));
    const subscription = query.subscribe({
      next: (progress) => setGoals(progress.goals),
      error: () => setGoals('error'),
    });
    return () => subscription.unsubscribe();
  }, []);

  if (goals === undefined) return <p>{text.loading}</p>;
  if (goals === 'error') return <p role="alert">{text.error}</p>;

  const { days, blanks } = monthDays(shown, settings.weekStartsOn);
  const move = (to: string) => {
    setShown(to);
    setSelected(to);
  };
  const chosen = daySummary(goals, selected, today, settings);

  return (
    <>
      <section className={styles.card}>
        <h2>{format(shown, { month: 'long', year: 'numeric' })}</h2>
        <div className={styles.controls}>
          <button aria-label={text.previous} onClick={() => move(addDays(days[0]!, -1))}>
            <ChevronLeft aria-hidden="true" />
          </button>
          <button onClick={() => move(today)}>{text.thisMonth}</button>
          <button aria-label={text.next} onClick={() => move(addDays(days.at(-1)!, 1))}>
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
        <div className={styles.grid}>
          {days.slice(0, 7).map((_, i) => (
            <span key={i} aria-hidden="true">
              {format(addDays('2027-01-04', i), { weekday: 'narrow' })}
            </span>
          ))}
          {Array.from({ length: blanks }, (_, i) => (
            <span key={`blank-${i}`} />
          ))}
          {days.map((date) => {
            const day = daySummary(goals, date, today, settings);
            const past = date <= today;
            const count = past && day.due > 0 ? `${day.done}/${day.due}` : '';
            const mark = day.rest ? text.rest : count || (day.extra ? `+${day.extra}` : '');
            return (
              <button
                key={date}
                className={past && day.due > 0 && day.done === day.due ? styles.full : undefined}
                aria-pressed={date === selected}
                aria-current={date === today ? 'date' : undefined}
                aria-label={`${format(date, { dateStyle: 'long' })} ${mark}`}
                onClick={() => setSelected(date)}
              >
                <strong>{Number(date.slice(8))}</strong>
                <small>{mark}</small>
              </button>
            );
          })}
        </div>
        <p>{text.key}</p>
      </section>
      <section className={styles.card}>
        <h2>{format(selected, { dateStyle: 'full' })}</h2>
        {chosen.items.length === 0 && <p>{text.none}</p>}
        <ul>
          {chosen.items.map(({ goal, state }) => (
            <li key={goal.id}>
              <strong>{goal.title}</strong>: {text.states[state as keyof typeof text.states]}
            </li>
          ))}
        </ul>
        {selected <= today && (
          <Link to="/" state={{ date: selected }}>
            {text.open}
          </Link>
        )}
      </section>
    </>
  );
}
