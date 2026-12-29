import { useEffect, useState } from 'react';
import { messages } from '../../app/messages';
import type { PlannerDate } from '../../lib/time/types';
import { db, taskStore } from '../../offline/planner';
import styles from './TodayScreen.module.css';

const text = messages.note;

export function Note({ date }: { date: PlannerDate }) {
  // Loaded once per date, so a background refresh never overwrites typing.
  const [content, setContent] = useState<string>();
  const [notice, setNotice] = useState('');

  useEffect(() => {
    db.notes
      .get(date)
      .then((note) => setContent(note?.content ?? ''))
      .catch(() => setNotice(text.error));
  }, [date]);

  async function save() {
    try {
      await taskStore.saveNote(date, content ?? '', new Date());
      setNotice(text.saved);
    } catch {
      setNotice(text.error);
    }
  }

  return (
    <section className={`${styles.card} ${styles.section}`}>
      <h2>{text.heading}</h2>
      <textarea
        aria-label={text.label}
        rows={5}
        maxLength={10000}
        disabled={content === undefined}
        value={content ?? ''}
        onChange={(e) => {
          setContent(e.target.value);
          setNotice('');
        }}
      />
      <button onClick={save}>{text.save}</button>
      <p role="status">{notice}</p>
    </section>
  );
}
