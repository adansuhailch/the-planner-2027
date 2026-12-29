import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { messages } from '../../app/messages';
import { loadProgress, unlockBadges } from '../../offline/progress';
import { db, deviceSettings, repository } from '../../offline/planner';
import { Report } from './Report';
import styles from './ProgressScreen.module.css';

const text = messages.streaks;

async function load() {
  return {
    ...(await loadProgress(db, repository, deviceSettings(), new Date())),
    badges: await db.achievements.toArray(),
  };
}

export function ProgressScreen() {
  const [data, setData] = useState<Awaited<ReturnType<typeof load>> | 'error'>();

  useEffect(() => {
    // Also picks up badges earned by history recorded earlier.
    unlockBadges(db, repository, deviceSettings(), new Date()).catch(() => setData('error'));
    const subscription = liveQuery(load).subscribe({
      next: setData,
      error: () => setData('error'),
    });
    return () => subscription.unsubscribe();
  }, []);

  if (data === undefined) return <p>{text.loading}</p>;
  if (data === 'error') return <p role="alert">{text.error}</p>;
  const { overall, goals, badges } = data;

  return (
    <>
      <section className={styles.card}>
        <h2>{text.overall}</h2>
        <p className={styles.big}>{text.count(overall.current, 'day')}</p>
        <p>{text.best(text.count(overall.longest, 'day'))}</p>
        <p>{text.hint}</p>
      </section>
      <Report />
      {goals.length > 0 && (
        <section className={styles.card}>
          <h2>{text.goals}</h2>
          <ul className={styles.list}>
            {goals.map(({ goal, streak }) => (
              <li key={goal.id}>
                <strong>{goal.title}</strong>: {text.count(streak.current, streak.unit)}.{' '}
                {text.best(text.count(streak.longest, streak.unit))}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className={styles.card}>
        <h2>{text.badges}</h2>
        <ul className={styles.badges}>
          {Object.entries(text.names).map(([key, [name, rule]]) => {
            const won = badges.filter((b) => b.id.split(':')[0] === key);
            const latest = won
              .map((b) => b.unlockedAt)
              .sort()
              .at(-1);
            return (
              <li key={key} className={latest ? styles.won : styles.locked}>
                <strong>{name}</strong>
                <span>{rule}</span>
                <span>
                  {latest ? text.earned(new Date(latest).toLocaleDateString()) : text.locked}
                  {won.length > 1 ? ` (×${won.length})` : ''}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
