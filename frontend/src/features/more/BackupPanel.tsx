import { useEffect, useState, type ChangeEvent } from 'react';
import { messages } from '../../app/messages';
import { createBackup, readBackup, restoreBackup, type Backup } from '../../offline/backup';
import { db } from '../../offline/planner';
import styles from '../goals/GoalsScreen.module.css';

const text = messages.backup;

export function BackupPanel() {
  const [pending, setPending] = useState<Backup>();
  const [notice, setNotice] = useState('');
  const [persisted, setPersisted] = useState<boolean>();

  // Ask the browser not to clear our data. It is allowed to refuse.
  useEffect(() => {
    navigator.storage
      ?.persist?.()
      .then(setPersisted)
      .catch(() => setPersisted(false));
  }, []);

  async function download() {
    try {
      const backup = await createBackup(db, new Date());
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(backup)], { type: 'application/json' }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = `planner-backup-${backup.exportedAt.slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice(text.exported);
    } catch {
      setNotice(text.failed);
    }
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = ''; // lets the same file be chosen again
    if (!file) return;
    setPending(undefined);
    setNotice('');
    try {
      if (file.size > 20_000_000) throw new Error('File too large');
      setPending(readBackup(await file.text()));
    } catch {
      setNotice(text.invalid);
    }
  }

  async function restore() {
    if (!pending) return;
    try {
      await restoreBackup(db, pending);
      setNotice(text.restored);
      setPending(undefined);
    } catch {
      setNotice(text.failed);
    }
  }

  return (
    <details className={styles.card}>
      <summary>{text.heading}</summary>
      <p>{text.intro}</p>
      {persisted !== undefined && <p>{persisted ? text.persisted : text.notPersisted}</p>}
      <button onClick={download}>{text.export}</button>
      <label>
        {text.choose}
        <input type="file" accept=".json,application/json" onChange={choose} />
      </label>
      {pending && (
        <>
          <p>
            {text.preview(
              pending.data.goals.filter((goal) => !goal.deletedAt).length,
              new Date(pending.exportedAt).toLocaleString(),
            )}
          </p>
          <p>{text.warning}</p>
          <button onClick={restore}>{text.restore}</button>
          <button onClick={() => setPending(undefined)}>{text.cancel}</button>
        </>
      )}
      <p role="status">{notice}</p>
    </details>
  );
}
