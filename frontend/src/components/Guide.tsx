import { CalendarDays, ChartColumn, Ellipsis, Stamp, Target, Trophy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { messages } from '../app/messages';
import styles from './Guide.module.css';

const text = messages.guide;
const icons = [Stamp, Target, Stamp, Trophy, CalendarDays, ChartColumn, Ellipsis];
const SEEN = 'guide-seen';

/** True until the guide has been closed once in this browser. */
export function isFirstVisit() {
  try {
    return window.localStorage.getItem(SEEN) === null;
  } catch {
    return false; // no storage or no window: do not interrupt
  }
}

export function Guide({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const page = text.steps[step]!;
  const Icon = icons[step]!;
  const last = step === text.steps.length - 1;

  useEffect(() => {
    const node = dialog.current;
    node?.showModal?.();
    return () => node?.close?.();
  }, []);

  function close() {
    try {
      window.localStorage.setItem(SEEN, 'yes');
    } catch {
      // The guide may show again next time, which is harmless.
    }
    onClose();
  }

  return (
    <dialog ref={dialog} className={styles.dialog} onCancel={close} aria-labelledby="guide-title">
      <p>{text.step(step + 1, text.steps.length)}</p>
      <span className={styles.icon} aria-hidden="true">
        <Icon size={40} />
      </span>
      <div aria-live="polite">
        <h2 id="guide-title">{page.title}</h2>
        <ul>
          {page.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </div>
      <div className={styles.buttons}>
        <button onClick={close}>{text.skip}</button>
        {step > 0 && <button onClick={() => setStep(step - 1)}>{text.back}</button>}
        <button className={styles.next} onClick={last ? close : () => setStep(step + 1)}>
          {last ? text.finish : text.next}
        </button>
      </div>
    </dialog>
  );
}
