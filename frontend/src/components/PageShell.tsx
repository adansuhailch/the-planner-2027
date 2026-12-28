import { messages } from '../app/messages';
import styles from './PageShell.module.css';

type PageShellProps = { title: string; description: string };

export function PageShell({ title, description }: PageShellProps) {
  return (
    <>
      <title>{`${title} | ${messages.appName}`}</title>
      <header className={styles.hero}>
        <h1 className={styles.title}>{title}</h1>
      </header>
      <section className={styles.card}>
        <h2>{messages.notAvailable}</h2>
        <p>{description}</p>
      </section>
    </>
  );
}
