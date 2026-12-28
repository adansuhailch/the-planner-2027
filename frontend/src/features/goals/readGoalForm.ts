import type { messages } from '../../app/messages';
import type { Cadence } from '../../lib/time/types';
import type { TrackingMode } from '../../offline/db';
import type { NewGoal } from '../../offline/repository';

type FormError = keyof typeof messages.goalForm.errors;

/** Turns what was typed into a goal, or says which field needs fixing. */
export function readGoalForm(data: FormData): { goal: NewGoal } | { error: FormError } {
  const text = (name: string) => String(data.get(name) ?? '').trim();
  const title = text('title');
  if (!title) return { error: 'title' };

  const trackingMode = text('mode') as TrackingMode;
  const type = text('cadence') as Cadence['type'];
  let cadence: Cadence;
  if (type === 'daily') {
    cadence = { type };
  } else if (type === 'weekdays') {
    const weekdays = data.getAll('weekday').map(Number);
    if (weekdays.length === 0) return { error: 'weekdays' };
    cadence = { type, weekdays };
  } else {
    const times = Number(text('times'));
    const max = type === 'weekly' ? 7 : 31;
    if (!Number.isInteger(times) || times < 1 || times > max) return { error: 'times' };
    cadence = { type, times };
  }

  const goal: NewGoal = {
    title,
    trackingMode,
    cadence,
    category: text('category'),
    icon: text('icon') || undefined,
    colorToken: text('colour') || undefined,
  };
  if (trackingMode === 'quantity' || trackingMode === 'duration') {
    const target = Number(text('target'));
    if (!(target > 0)) return { error: 'target' };
    // Durations are stored in seconds and typed in minutes.
    goal.target = trackingMode === 'duration' ? Math.round(target * 60) : target;
    goal.unit = trackingMode === 'duration' ? 'minutes' : text('unit') || undefined;
  }
  if (trackingMode === 'checklist') {
    goal.checklist = text('items')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (goal.checklist.length === 0) return { error: 'items' };
  }
  return { goal };
}
