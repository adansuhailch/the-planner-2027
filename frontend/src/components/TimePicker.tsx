import { Clock } from 'lucide-react';
import { useRef, useState } from 'react';
import { messages } from '../app/messages';
import styles from './Pickers.module.css';

const text = messages.picker;
const two = (n: number) => String(n).padStart(2, '0');
const show = (time: string) =>
  new Date(`2027-01-01T${time}`).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

/** A clock face: choose the hour, then the minutes. Stores 'HH:mm'. */
export function TimePicker({
  label,
  name,
  defaultValue = '',
}: {
  label: string;
  name: string;
  defaultValue?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [hour, setHour] = useState(9); // 0 to 23
  const [minute, setMinute] = useState(0);
  const [face, setFace] = useState<'hour' | 'minute'>('hour');
  const dialog = useRef<HTMLDialogElement>(null);
  const afternoon = hour >= 12;

  function open() {
    const [h = 9, m = 0] = value ? value.split(':').map(Number) : [];
    setHour(h);
    setMinute(m);
    setFace('hour');
    dialog.current?.showModal();
  }
  const close = () => dialog.current?.close();
  const set = (next: string) => {
    setValue(next);
    close();
  };

  const numbers = Array.from({ length: 12 }, (_, i) => (face === 'hour' ? i || 12 : i * 5));

  return (
    <div className={styles.field}>
      <span>{label}</span>
      <button
        type="button"
        className={styles.trigger}
        aria-label={`${label}: ${value ? show(value) : text.noTime}`}
        onClick={open}
      >
        <Clock aria-hidden="true" />
        {value ? show(value) : text.chooseTime}
      </button>
      <input type="hidden" name={name} value={value} />
      <dialog ref={dialog} className={styles.dialog} aria-label={label}>
        <p className={styles.reading} aria-live="polite">
          <button type="button" aria-pressed={face === 'hour'} onClick={() => setFace('hour')}>
            {two(hour % 12 || 12)}
          </button>
          :
          <button type="button" aria-pressed={face === 'minute'} onClick={() => setFace('minute')}>
            {two(minute)}
          </button>
        </p>
        <div className={styles.actions}>
          {[false, true].map((pm) => (
            <button
              type="button"
              key={String(pm)}
              aria-pressed={afternoon === pm}
              onClick={() => setHour((hour % 12) + (pm ? 12 : 0))}
            >
              {pm ? text.pm : text.am}
            </button>
          ))}
        </div>
        <div className={styles.clock} role="group" aria-label={text[face]}>
          {numbers.map((n, i) => (
            <button
              type="button"
              key={n}
              style={{ rotate: `${i * 30}deg`, translate: '0' }}
              aria-pressed={face === 'hour' ? n === (hour % 12 || 12) : n === minute}
              onClick={() => {
                if (face === 'minute') return setMinute(n);
                setHour((n % 12) + (afternoon ? 12 : 0));
                setFace('minute');
              }}
            >
              <span style={{ rotate: `${-i * 30}deg` }}>{face === 'hour' ? n : two(n)}</span>
            </button>
          ))}
        </div>
        {face === 'minute' && (
          <div className={styles.actions}>
            <button type="button" onClick={() => setMinute((minute + 59) % 60)}>
              {text.earlier}
            </button>
            <button type="button" onClick={() => setMinute((minute + 1) % 60)}>
              {text.later}
            </button>
          </div>
        )}
        <div className={styles.actions}>
          <button type="button" onClick={() => set('')}>
            {text.clear}
          </button>
          <button type="button" onClick={close}>
            {text.cancel}
          </button>
          <button
            type="button"
            className={styles.confirm}
            onClick={() => set(`${two(hour)}:${two(minute)}`)}
          >
            {text.set}
          </button>
        </div>
      </dialog>
    </div>
  );
}
