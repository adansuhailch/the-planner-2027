import type { ReactNode } from 'react';
import { messages } from '../app/messages';
import styles from './PageShell.module.css';

type PageShellProps = { title: string; description: string; children?: ReactNode };

export function PageShell({ title, description, children }: PageShellProps) {
  return (
    <>
      <title>{`${title} | ${messages.appName}`}</title>
      <header className={styles.hero}>
        <h1 className={styles.title}>{title}</h1>
      </header>
      {children ?? (
        <section className={styles.card}>
          <h2>{messages.notAvailable}</h2>
          <p>{description}</p>
        </section>
      )}
    </>
  );
}
