import type { FormEvent } from 'react';
import { messages } from '../../app/messages';
import type { LogChange, createRepository } from '../../offline/repository';
import { GoalBadge } from '../../components/GoalBadge';
import styles from './TodayScreen.module.css';

export type DayRow = Awaited<ReturnType<ReturnType<typeof createRepository>['loadDay']>>[number];

const text = messages.today;
const round = (value: number) => Math.round(value * 10) / 10;

type Props = {
  row: DayRow;
  streak?: string;
  onFocus?: () => void;
  timing?: boolean;
  onResolve: (overrideId: string) => void;
  onChange: (change: LogChange) => void;
};

export function GoalCard({ row, streak, onChange, onResolve, onFocus, timing }: Props) {
  const { goal, category, state, period, target, unit, total, items } = row;
  // Durations are stored in seconds and shown in minutes.
  const scale = goal.trackingMode === 'duration' ? 60 : 1;
  const counted = goal.trackingMode === 'quantity' || goal.trackingMode === 'duration';
  const status = state === 'completed' ? text.states.completed : text.states[state as 'pending'];

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const value = Number(new FormData(form).get('amount'));
    if (value > 0) onChange({ type: 'add', value: value * scale });
    form.reset();
  }

  return (
    <li className={styles.card}>
      <div className={styles.row}>
        <GoalBadge icon={goal.icon} colour={goal.colorToken} />
        <h2>{goal.title}</h2>
        <strong className={state === 'completed' ? styles.badge : undefined}>{status}</strong>
      </div>
      {category && <p>{category}</p>}
      {row.specialName && <p>{messages.special.active(row.specialName)}</p>}
      {row.conflicts.length > 0 && (
        <div className={styles.row} role="group">
          <p>{messages.special.clash}</p>
          {row.conflicts.map((option) => (
            <button key={option.id} onClick={() => onResolve(option.id)}>
              {messages.special.use(option.name)}
              {option.target !== null && ` (${option.target / scale})`}
            </button>
          ))}
        </div>
      )}
      {streak && <p>{messages.streaks.card(streak)}</p>}
      {period && (
        <p>{(period.type === 'monthly' ? text.month : text.week)(period.done, period.required)}</p>
      )}
      {counted && target !== null && (
        <>
          <p>{text.progress(round(total / scale), target / scale, unit ?? '')}</p>
          {goal.trackingMode === 'duration' && onFocus && (
            <button className={styles.focus} onClick={onFocus}>
              {timing ? messages.timer.open : messages.timer.start}
            </button>
          )}
          <form className={styles.row} onSubmit={add}>
            <input name="amount" type="number" min="0" step="any" aria-label={text.amount} />
            <button type="submit">{text.add}</button>
            {total > 0 && (
              <button type="button" onClick={() => onChange({ type: 'undoAdd' })}>
                {text.undoAdd}
              </button>
            )}
          </form>
        </>
      )}
      {items.map((item) => (
        <label key={item.id} className={styles.row}>
          <input
            type="checkbox"
            checked={item.done}
            onChange={(e) =>
              onChange({ type: 'tick', templateItemId: item.id, done: e.target.checked })
            }
          />
          {item.label}
        </label>
      ))}
      <div className={styles.row}>
        {goal.trackingMode === 'completion' && (
          <button onClick={() => onChange({ type: 'done', done: state !== 'completed' })}>
            {state === 'completed' ? text.undoDone : text.done}
          </button>
        )}
        {state !== 'completed' && (
          <button onClick={() => onChange({ type: state === 'skipped' ? 'unskip' : 'skip' })}>
            {state === 'skipped' ? text.unskip : text.skip}
          </button>
        )}
      </div>
    </li>
  );
}
