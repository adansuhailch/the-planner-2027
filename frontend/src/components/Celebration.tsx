import { domAnimation, LazyMotion, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { useEffect, useRef } from 'react';
import { messages } from '../app/messages';
import styles from './Celebration.module.css';

export type Party = { kind: 'streak'; days: number } | { kind: 'badge'; name: string };

const text = messages.party;
const colours = ['--goal-orange', '--goal-sky', '--goal-green', '--goal-pink'];

/** Full-screen reward. It appears after saving, and Skip or Escape closes it at once. */
export function Celebration({ party, onClose }: { party: Party; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const still = useReducedMotion();

  useEffect(() => {
    const node = dialog.current;
    node?.showModal?.();
    return () => node?.close?.();
  }, []);

  const badge = party.kind === 'badge';
  const pieces = still ? 0 : badge ? 28 : 16;

  return (
    <dialog ref={dialog} className={styles.dialog} onClose={onClose} aria-labelledby="party-title">
      <LazyMotion features={domAnimation} strict>
        <div className={styles.stage}>
          {Array.from({ length: pieces }, (_, i) => {
            const angle = (i / pieces) * Math.PI * 2;
            const reach = 110 + (i % 4) * 25;
            return (
              <m.span
                key={i}
                aria-hidden="true"
                className={styles.piece}
                style={{ background: `var(${colours[i % 4]})` }}
                initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
                animate={{
                  x: Math.cos(angle) * reach,
                  y: Math.sin(angle) * reach + 40,
                  opacity: 0,
                  rotate: 260,
                }}
                transition={{ delay: 0.3, duration: 1.1, ease: 'easeOut' }}
              />
            );
          })}
          {/* The stamp drops in and settles, like pressing it onto paper. */}
          <m.div
            className={badge ? styles.badge : styles.stamp}
            initial={still ? false : { scale: 2.6, rotate: -25, opacity: 0 }}
            animate={{ scale: 1, rotate: -6, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 16 }}
          >
            {party.kind === 'streak' ? party.days : '★'}
          </m.div>
        </div>
        <m.div
          initial={still ? false : { y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.25 }}
        >
          <h2 id="party-title">
            {party.kind === 'streak' ? text.streak(party.days) : text.badge(party.name)}
          </h2>
          <p>{party.kind === 'streak' ? text.streakNote : text.badgeNote}</p>
        </m.div>
        {party.kind === 'streak' && (
          <div className={styles.week} aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => {
              const filled = i <= (party.days - 1) % 7;
              return (
                <m.span
                  key={i}
                  className={filled ? styles.filled : styles.hollow}
                  initial={still ? false : { scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.4 + i * 0.08, type: 'spring' }}
                />
              );
            })}
          </div>
        )}
        <button className={styles.button} onClick={onClose}>
          {text.close}
        </button>
      </LazyMotion>
    </dialog>
  );
}
