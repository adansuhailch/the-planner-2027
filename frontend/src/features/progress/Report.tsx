import { ChevronLeft, ChevronRight } from 'lucide-react';
import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { messages } from '../../app/messages';
import {
  buildReport,
  rangeOf,
  rate,
  type Range,
  type ReportGoal,
} from '../../lib/analytics/report';
import { addDays, plannerDate } from '../../lib/time/dates';
import { loadProgress } from '../../offline/progress';
import { db, deviceSettings, repository } from '../../offline/planner';
import styles from './ProgressScreen.module.css';

const text = messages.report;

async function loadGoals(): Promise<ReportGoal[]> {
  const { goals } = await loadProgress(db, repository, deviceSettings(), new Date());
  const logs = await db.logs.toArray();
  const entries = (await db.entries.toArray()).filter((e) => !e.deletedAt);
  return goals.map(({ goal, history }) => {
    const duration = goal.trackingMode === 'duration';
    return {
      id: goal.id,
      title: goal.title,
      history,
      entries: logs
        .filter((log) => log.goalId === goal.id && !log.deletedAt)
        .flatMap((log) =>
          entries
            .filter((entry) => entry.goalLogId === log.id)
            .map((entry) => ({
              date: log.localDate,
              value: duration ? entry.value / 60 : entry.value,
              unit: log.unitSnapshot || goal.title,
            })),
        ),
    };
  });
}

const percent = (value: number | null) => (value === null ? text.none : `${value}%`);
const number = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 1 });
const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(undefined, options);

export function Report() {
  const settings = deviceSettings();
  const today = plannerDate(new Date(), settings);
  const [range, setRange] = useState<Range>('week');
  const [date, setDate] = useState(today);
  const [goals, setGoals] = useState<ReportGoal[]>();

  useEffect(() => {
    // The screen around this one reports loading errors.
    const subscription = liveQuery(loadGoals).subscribe({ next: setGoals, error: () => {} });
    return () => subscription.unsubscribe();
  }, []);

  if (!goals) return null;
  const span = rangeOf(range, date, settings.weekStartsOn);
  const report = buildReport(goals, span, today, settings);
  const before = rangeOf(range, addDays(span.start, -1), settings.weekStartsOn);
  const last = buildReport(goals, before, today, settings);

  const bars: { label: string; value: number | null }[] = [];
  if (range === 'year') {
    report.months.forEach((m, i) =>
      bars.push({
        label: format(`2027-${String(i + 1).padStart(2, '0')}-01`, { month: 'short' }),
        value: rate(m.completed, m.required),
      }),
    );
  } else if (range !== 'day') {
    for (let day = span.start; day <= span.end; day = addDays(day, 1)) {
      const count = report.days.get(day);
      bars.push({
        label: format(day, range === 'week' ? { weekday: 'short' } : { day: 'numeric' }),
        value: count ? rate(count.completed, count.required) : null,
      });
    }
  }

  const title =
    range === 'year'
      ? span.start.slice(0, 4)
      : range === 'month'
        ? format(span.start, { month: 'long', year: 'numeric' })
        : range === 'day'
          ? format(span.start, { dateStyle: 'medium' })
          : `${format(span.start, { day: 'numeric', month: 'short' })} – ${format(span.end, { day: 'numeric', month: 'short' })}`;

  return (
    <section className={styles.card}>
      <h2>{text.heading}</h2>
      <div className={styles.controls}>
        {(Object.keys(text.ranges) as Range[]).map((key) => (
          <button key={key} aria-pressed={key === range} onClick={() => setRange(key)}>
            {text.ranges[key]}
          </button>
        ))}
      </div>
      <div className={styles.controls}>
        <button aria-label={text.previous} onClick={() => setDate(before.end)}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <button
          aria-label={text.next}
          onClick={() => setDate(addDays(span.end, 1))}
          disabled={span.end >= today}
        >
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
      <h3>{title}</h3>
      <p>{text.rate}</p>
      <p className={styles.big}>{percent(report.rate)}</p>
      <p>{text.counts(report.completed, report.skipped, report.missed)}</p>
      <p>{text.perfect(percent(report.perfectRate))}</p>
      {report.rate !== null && last.rate !== null && report.required >= 5 && last.required >= 5 && (
        <p>{text.trend(report.rate - last.rate)}</p>
      )}
      {bars.length > 0 && (
        <>
          <h3>{text.chart}</h3>
          {bars.map((bar, index) => (
            <div key={index} className={styles.bar}>
              <span>{bar.label}</span>
              <span className={styles.track} aria-hidden="true">
                <span className={styles.fill} style={{ width: `${bar.value ?? 0}%` }} />
              </span>
              <span>{percent(bar.value)}</span>
            </div>
          ))}
        </>
      )}
      <h3>{text.totals}</h3>
      {report.totals.length === 0 && <p>{text.empty}</p>}
      <ul>
        {report.totals.map((t) => (
          <li key={t.unit}>{text.total(number(t.total), t.unit, number(t.average))}</li>
        ))}
      </ul>
      <h3>{text.byGoal}</h3>
      <ul className={styles.list}>
        {report.perGoal.map((goal) => (
          <li key={goal.id}>
            <strong>{goal.title}</strong>:{' '}
            {goal.periods
              ? text.periods(goal.successes, goal.periods)
              : percent(rate(goal.completed, goal.required))}
          </li>
        ))}
      </ul>
      <p>{text.note}</p>
    </section>
  );
}
