import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { messages } from '../app/messages';
import { monthDays } from '../lib/calendar/month';
import { addDays, plannerDate } from '../lib/time/dates';
import { deviceSettings } from '../offline/planner';
import styles from './Pickers.module.css';

const text = messages.picker;
const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(undefined, options);

type Props = {
  label: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (date: string) => void;
  min?: string;
  max?: string;
};

/** The app's own calendar, used instead of the phone's date control. */
export function DatePicker({ label, name, value, defaultValue = '', onChange, min, max }: Props) {
  const [own, setOwn] = useState(defaultValue);
  const [shown, setShown] = useState<string>();
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const chosen = value ?? own;
  const today = plannerDate(new Date(), deviceSettings());
  const allowed = (date: string) => (!min || date >= min) && (!max || date <= max);

  // Clearing the surrounding form clears the picker too.
  useEffect(() => {
    const form = root.current?.closest('form');
    const reset = () => setOwn(defaultValue);
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, [defaultValue]);

  useEffect(() => {
    if (shown && !dialog.current?.open) dialog.current?.showModal();
  }, [shown]);

  const close = () => {
    dialog.current?.close();
    setShown(undefined);
  };
  const pick = (date: string) => {
    setOwn(date);
    onChange?.(date);
    close();
  };

  function arrows(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    const from = (event.target as HTMLElement).dataset.date;
    if (!step || !from) return;
    event.preventDefault();
    dialog.current
      ?.querySelector<HTMLButtonElement>(`[data-date="${addDays(from, step)}"]`)
      ?.focus();
  }

  const month = shown ? monthDays(shown, 1) : undefined;

  return (
    <div ref={root} className={styles.field}>
      <span>{label}</span>
      <button
        type="button"
        className={styles.trigger}
        aria-label={`${label}: ${chosen ? format(chosen, { dateStyle: 'long' }) : text.noDate}`}
        onClick={() => setShown(chosen || (min && min > today ? min : today))}
      >
        <CalendarDays aria-hidden="true" />
        {chosen ? format(chosen, { dateStyle: 'medium' }) : text.chooseDate}
      </button>
      {name && <input type="hidden" name={name} value={chosen} />}
      <dialog ref={dialog} className={styles.dialog} onClose={() => setShown(undefined)}>
        {month && shown && (
          <>
            <div className={styles.head}>
              <button
                type="button"
                aria-label={text.previousMonth}
                onClick={() => setShown(addDays(month.days[0]!, -1))}
              >
                <ChevronLeft aria-hidden="true" />
              </button>
              <strong aria-live="polite">
                {format(shown, { month: 'long', year: 'numeric' })}
              </strong>
              <button
                type="button"
                aria-label={text.nextMonth}
                onClick={() => setShown(addDays(month.days.at(-1)!, 1))}
              >
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
            <div className={styles.grid} onKeyDown={arrows}>
              {month.days.slice(0, 7).map((_, i) => (
                <span key={i} aria-hidden="true">
                  {format(addDays('2027-01-04', i), { weekday: 'narrow' })}
                </span>
              ))}
              {Array.from({ length: month.blanks }, (_, i) => (
                <span key={`blank-${i}`} />
              ))}
              {month.days.map((date) => (
                <button
                  type="button"
                  key={date}
                  data-date={date}
                  disabled={!allowed(date)}
                  aria-pressed={date === chosen}
                  aria-current={date === today ? 'date' : undefined}
                  aria-label={format(date, { dateStyle: 'long' })}
                  onClick={() => pick(date)}
                >
                  {Number(date.slice(8))}
                </button>
              ))}
            </div>
            <div className={styles.actions}>
              {value === undefined && (
                <button type="button" onClick={() => pick('')}>
                  {text.clear}
                </button>
              )}
              <button type="button" onClick={close}>
                {text.cancel}
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
