import { useEffect, useRef, useState } from 'react';
import { messages } from '../../app/messages';
import { clock, elapsed, pause, type Timer } from '../../lib/timer/timer';
import styles from './FocusTimer.module.css';

const text = messages.timer;
const KEY = 'focus-timer';

export function loadTimer(): Timer | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as Timer | null;
    return saved && typeof saved.goalId === 'string' && typeof saved.banked === 'number'
      ? saved
      : null;
  } catch {
    return null;
  }
}

export function storeTimer(timer: Timer | null) {
  try {
    if (timer) window.localStorage.setItem(KEY, JSON.stringify(timer));
    else window.localStorage.removeItem(KEY);
  } catch {
    // The timer still works while the app stays open.
  }
}

type Props = {
  title: string;
  timer: Timer;
  done: number; // seconds already saved for that day
  target: number;
  onChange: (timer: Timer) => void;
  onSave: (seconds: number) => void;
  onDiscard: () => void;
  onHide: () => void;
};

export function FocusTimer({ title, timer, done, target, ...actions }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [now, setNow] = useState(() => Date.now());
  const seconds = elapsed(timer, now);
  const share = Math.min(1, (done + seconds) / target);
  const running = timer.startedAt !== null;

  useEffect(() => {
    const node = dialog.current;
    node?.showModal?.();
    const tick = setInterval(() => setNow(Date.now()), 500);
    return () => {
      clearInterval(tick);
      node?.close?.();
    };
  }, []);

  function toggle() {
    const at = Date.now();
    setNow(at);
    actions.onChange(running ? pause(timer, at) : { ...timer, startedAt: at });
  }

  return (
    <dialog ref={dialog} className={styles.dialog} onCancel={actions.onHide} aria-label={title}>
      <h2>{title}</h2>
      <div className={styles.face}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" className={styles.track} />
          <circle
            cx="60"
            cy="60"
            r="52"
            className={styles.ring}
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={100 - share * 100}
          />
        </svg>
        <strong className={running ? styles.running : undefined}>{clock(seconds)}</strong>
      </div>
      <p role="status">{share >= 1 ? text.reached : text.left(clock(target - done - seconds))}</p>
      <div className={styles.buttons}>
        <button onClick={toggle}>{running ? text.pause : text.resume}</button>
        <button
          className={styles.save}
          disabled={seconds < 1}
          onClick={() => actions.onSave(seconds)}
        >
          {text.save}
        </button>
        <button onClick={actions.onHide}>{text.hide}</button>
        <button onClick={actions.onDiscard}>{text.discard}</button>
      </div>
    </dialog>
  );
}
