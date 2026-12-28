import { v4 as uuid, v5 as uuidFrom } from 'uuid';
import { plannerDate } from '../lib/time/dates';
import { dayState, periodState, scheduleOn } from '../lib/time/goalState';
import type { Cadence, GoalHistory, PlannerDate, TimeSettings } from '../lib/time/types';
import type { Goal, GoalLog, Meta, PlannerDb, TrackingMode } from './db';

const LOG_NAMESPACE = '6f9a4a4e-1d0b-4f55-9a1e-2c7b6f0d2027';

export type NewGoal = {
  title: string;
  trackingMode: TrackingMode;
  categoryId?: string;
  cadence: Cadence;
  target?: number;
  unit?: string;
  checklist?: string[];
};

export type LogChange =
  | { type: 'done'; done: boolean }
  | { type: 'skip' }
  | { type: 'unskip' }
  | { type: 'undoAdd' }
  | { type: 'add'; value: number }
  | { type: 'tick'; templateItemId: string; done: boolean };

const meta = (now: Date, id: string = uuid()): Meta => ({
  id,
  version: 1,
  createdAt: now.toISOString(),
  updatedAt: now.toISOString(),
  deletedAt: null,
});

function validate(input: NewGoal) {
  const { title, trackingMode, cadence, target, checklist } = input;
  if (!title.trim() || title.trim().length > 100)
    throw new Error('Title needs 1 to 100 characters');
  const needsTarget = trackingMode === 'quantity' || trackingMode === 'duration';
  if (needsTarget && !(target && target > 0)) throw new Error('Target must be above zero');
  if (trackingMode === 'checklist' && !checklist?.some((label) => label.trim())) {
    throw new Error('A checklist needs at least one item');
  }
  if (cadence.type === 'weekdays' && cadence.weekdays.length === 0) {
    throw new Error('Choose at least one weekday');
  }
  if ((cadence.type === 'weekly' || cadence.type === 'monthly') && !(cadence.times >= 1)) {
    throw new Error('Times per period must be at least 1');
  }
}

/** Screens use these functions and never touch Dexie tables directly. */
export function createRepository(db: PlannerDb) {
  const audit = (
    now: Date,
    entityType: string,
    entityId: string,
    localDate: PlannerDate | null,
    action: string,
    before: unknown,
    after: unknown,
  ) =>
    db.events.add({
      id: uuid(),
      entityType,
      entityId,
      localDate,
      action,
      before,
      after,
      occurredAt: now.toISOString(),
    });

  async function createGoal(input: NewGoal, settings: TimeSettings, now: Date) {
    validate(input);
    const today = plannerDate(now, settings);
    const goal: Goal = {
      ...meta(now),
      title: input.title.trim(),
      trackingMode: input.trackingMode,
      categoryId: input.categoryId ?? null,
      startsOn: today,
      endsOn: null,
      archivedOn: null,
    };
    // One transaction: everything is saved, or nothing is.
    await db.transaction(
      'rw',
      [db.goals, db.schedules, db.checklistTemplates, db.events],
      async () => {
        await db.goals.add(goal);
        await db.schedules.add({
          ...meta(now),
          goalId: goal.id,
          effectiveFrom: today,
          effectiveTo: null,
          cadence: input.cadence,
          target: input.target ?? null,
          unit: input.unit ?? null,
        });
        const labels = (input.checklist ?? []).map((label) => label.trim()).filter(Boolean);
        await db.checklistTemplates.bulkAdd(
          labels.map((label, sortOrder) => ({
            ...meta(now),
            goalId: goal.id,
            label,
            sortOrder,
            effectiveFrom: today,
            effectiveTo: null,
          })),
        );
        await audit(now, 'goal', goal.id, today, 'create', null, goal);
      },
    );
    return goal;
  }

  const listGoals = () => db.goals.filter((goal) => goal.deletedAt === null).sortBy('createdAt');

  async function recordLog(
    goalId: string,
    date: PlannerDate,
    change: LogChange,
    settings: TimeSettings,
    now: Date,
  ) {
    if (change.type === 'add' && !(change.value > 0)) throw new Error('Amount must be above zero');
    const tables = [
      db.goals,
      db.schedules,
      db.checklistTemplates,
      db.logs,
      db.logItems,
      db.entries,
      db.events,
    ];
    return db.transaction('rw', tables, async () => {
      const goal = await db.goals.get(goalId);
      if (!goal || goal.deletedAt) throw new Error('Goal not found');
      if (date < goal.startsOn || date > plannerDate(now, settings)) {
        throw new Error('Date is outside the goal’s history');
      }
      const id = uuidFrom(`${goalId}:${date}`, LOG_NAMESPACE);
      let log = await db.logs.get(id);
      const before = log ? { ...log } : null;
      if (!log) {
        const versions = await db.schedules.where({ goalId }).toArray();
        const schedule = scheduleOn({ schedules: versions }, date);
        log = {
          ...meta(now, id),
          goalId,
          localDate: date,
          status: 'open',
          markedDoneAt: null,
          skippedAt: null,
          completedAt: null,
          targetSnapshot: schedule?.target ?? null,
          unitSnapshot: schedule?.unit ?? null,
          timezoneSnapshot: settings.timeZone,
          dayStartSnapshot: settings.dayStartMinutes,
        } satisfies GoalLog;
        const templates = await db.checklistTemplates
          .where({ goalId })
          .filter(
            (t) => t.effectiveFrom <= date && (t.effectiveTo === null || date <= t.effectiveTo),
          )
          .toArray();
        await db.logItems.bulkAdd(
          templates.map((t) => ({
            ...meta(now, uuidFrom(`${id}:${t.id}`, LOG_NAMESPACE)),
            goalLogId: id,
            templateItemId: t.id,
            labelSnapshot: t.label,
            sortOrder: t.sortOrder,
            completedAt: null,
          })),
        );
      }

      const time = now.toISOString();
      if (change.type === 'done') {
        log.markedDoneAt = change.done ? time : null;
        log.skippedAt = null;
      } else if (change.type === 'skip') {
        log.skippedAt = time;
        log.markedDoneAt = null;
      } else if (change.type === 'unskip') {
        log.skippedAt = null;
      } else if (change.type === 'undoAdd') {
        // The entry is kept and marked as deleted, so history is not lost.
        const rows = await db.entries.where({ goalLogId: id }).sortBy('recordedAt');
        const last = rows.filter((e) => !e.deletedAt).at(-1);
        if (last) await db.entries.update(last.id, { deletedAt: time, updatedAt: time });
      } else if (change.type === 'add') {
        await db.entries.add({
          ...meta(now),
          goalLogId: id,
          value: change.value,
          recordedAt: time,
        });
      } else {
        const itemId = uuidFrom(`${id}:${change.templateItemId}`, LOG_NAMESPACE);
        const changed = await db.logItems.update(itemId, {
          completedAt: change.done ? time : null,
          updatedAt: time,
        });
        if (!changed) throw new Error('Checklist item not found');
      }

      const entries = await db.entries.where({ goalLogId: id }).toArray();
      const total = entries.reduce((sum, e) => sum + (e.deletedAt ? 0 : e.value), 0);
      const items = await db.logItems.where({ goalLogId: id }).toArray();
      const reached =
        log.markedDoneAt !== null ||
        (log.targetSnapshot !== null && total >= log.targetSnapshot) ||
        (items.length > 0 && items.every((item) => item.completedAt !== null));

      log.status = reached ? 'completed' : log.skippedAt ? 'skipped' : 'open';
      log.completedAt = reached ? (log.completedAt ?? time) : null;
      log.updatedAt = time;
      log.version = before ? before.version + 1 : 1;
      await db.logs.put(log);
      await audit(now, 'goalLog', id, date, change.type, before, { ...log, change });
      return { log, total };
    });
  }

  /** Everything the time engine needs to know about one goal. */
  async function loadHistory(goalId: string): Promise<GoalHistory> {
    const goal = await db.goals.get(goalId);
    if (!goal) throw new Error('Goal not found');
    const alive = <T extends Meta>(rows: T[]) => rows.filter((row) => row.deletedAt === null);
    const logs = alive(await db.logs.where({ goalId }).toArray());
    const dates = (status: GoalLog['status']) =>
      new Set(logs.filter((log) => log.status === status).map((log) => log.localDate));
    const rests = await db.restDays
      .filter((r) => r.goalId === null || r.goalId === goalId)
      .toArray();
    return {
      startsOn: goal.startsOn,
      endsOn: goal.endsOn,
      archivedOn: goal.archivedOn,
      schedules: alive(await db.schedules.where({ goalId }).toArray()),
      pauses: alive(await db.pauses.where({ goalId }).toArray()),
      restDays: alive(rests),
      completed: dates('completed'),
      skipped: dates('skipped'),
    };
  }

  /** What the Today screen shows: every goal that is due or counting on `date`. */
  async function loadDay(date: PlannerDate, settings: TimeSettings) {
    const rows = [];
    for (const goal of await listGoals()) {
      const history = await loadHistory(goal.id);
      const state = dayState(history, date, date, settings);
      if (['outOfRange', 'paused', 'rest', 'notScheduled'].includes(state)) continue;
      const schedule = scheduleOn(
        { schedules: await db.schedules.where({ goalId: goal.id }).toArray() },
        date,
      );
      const logId = uuidFrom(`${goal.id}:${date}`, LOG_NAMESPACE);
      const entries = await db.entries.where({ goalLogId: logId }).toArray();
      const ticked = await db.logItems.where({ goalLogId: logId }).toArray();
      const templates = await db.checklistTemplates.where({ goalId: goal.id }).sortBy('sortOrder');
      rows.push({
        goal,
        state,
        period: periodState(history, date, date, settings),
        target: schedule?.target ?? null,
        unit: schedule?.unit ?? null,
        total: entries.reduce((sum, e) => sum + (e.deletedAt ? 0 : e.value), 0),
        items: templates
          .filter((t) => t.effectiveFrom <= date && (!t.effectiveTo || date <= t.effectiveTo))
          .map((t) => ({
            id: t.id,
            label: t.label,
            done: ticked.some((i) => i.templateItemId === t.id && i.completedAt !== null),
          })),
      });
    }
    return rows;
  }

  return { createGoal, listGoals, recordLog, loadHistory, loadDay };
}
