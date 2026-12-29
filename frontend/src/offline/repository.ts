import { v4 as uuid, v5 as uuidFrom } from 'uuid';
import { addDays, plannerDate } from '../lib/time/dates';
import { specialOn } from '../lib/time/overrides';
import { dayState, editStartsOn, periodState, scheduleOn } from '../lib/time/goalState';
import type { Cadence, GoalHistory, PlannerDate, TimeSettings } from '../lib/time/types';
import type { Goal, GoalLog, Meta, PlannerDb, TrackingMode } from './db';

const LOG_NAMESPACE = '6f9a4a4e-1d0b-4f55-9a1e-2c7b6f0d2027';

export type NewGoal = {
  title: string;
  trackingMode: TrackingMode;
  category?: string;
  icon?: string;
  colorToken?: string;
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

  /** Finds a category by name, ignoring capitals, or creates it. */
  async function categoryFor(name: string | undefined, now: Date) {
    const clean = name?.trim().slice(0, 50);
    if (!clean) return null;
    const found = await db.categories
      .filter((c) => !c.deletedAt && c.name.toLowerCase() === clean.toLowerCase())
      .first();
    if (found) return found.id;
    const category = { ...meta(now), name: clean, icon: null, colorToken: null };
    await db.categories.add(category);
    return category.id;
  }

  const categoryName = async (id: string | null) =>
    id ? (await db.categories.get(id))?.name : undefined;

  async function createGoal(input: NewGoal, settings: TimeSettings, now: Date) {
    validate(input);
    const today = plannerDate(now, settings);
    const goal: Goal = {
      ...meta(now),
      title: input.title.trim(),
      trackingMode: input.trackingMode,
      categoryId: null,
      icon: input.icon,
      colorToken: input.colorToken,
      startsOn: today,
      endsOn: null,
      archivedOn: null,
    };
    // One transaction: everything is saved, or nothing is.
    await db.transaction(
      'rw',
      [db.goals, db.schedules, db.checklistTemplates, db.events, db.categories],
      async () => {
        goal.categoryId = await categoryFor(input.category, now);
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
      db.pauses,
      db.restDays,
      db.specialDays,
      db.overrides,
      db.resolutions,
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
        const versions = (await db.schedules.where({ goalId }).toArray()).filter(
          (v) => !v.deletedAt,
        );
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

      const history = await loadHistory(goalId);
      const special = specialOn(history, date, settings).override;
      const normal = scheduleOn(history, date)?.target ?? null;
      log.targetSnapshot = special?.target ?? normal;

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
    const overrides = [];
    for (const change of alive(await db.overrides.where({ goalId }).toArray())) {
      const day = await db.specialDays.get(change.specialDayId);
      if (!day || day.deletedAt) continue;
      overrides.push({ ...change, startsOn: day.startsOn, endsOn: day.endsOn, name: day.name });
    }
    const picks = alive(await db.resolutions.where({ goalId }).toArray());
    return {
      overrides,
      resolutions: Object.fromEntries(picks.map((p) => [p.localDate, p.overrideId])),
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
  async function loadDay(date: PlannerDate, settings: TimeSettings, today = date) {
    const rows = [];
    for (const goal of await listGoals()) {
      const history = await loadHistory(goal.id);
      const state = dayState(history, date, today, settings);
      if (['outOfRange', 'paused', 'rest', 'notScheduled'].includes(state)) continue;
      const schedule = scheduleOn(
        {
          schedules: (await db.schedules.where({ goalId: goal.id }).toArray()).filter(
            (v) => !v.deletedAt,
          ),
        },
        date,
      );
      const logId = uuidFrom(`${goal.id}:${date}`, LOG_NAMESPACE);
      const entries = await db.entries.where({ goalLogId: logId }).toArray();
      const ticked = await db.logItems.where({ goalLogId: logId }).toArray();
      const templates = await db.checklistTemplates.where({ goalId: goal.id }).sortBy('sortOrder');
      const special = specialOn(history, date, settings);
      rows.push({
        goal,
        category: await categoryName(goal.categoryId),
        specialName: history.overrides?.find((o) => o.id === special.override?.id)?.name,
        conflicts: special.conflicts.map((c) => ({
          id: c.id,
          name: history.overrides?.find((o) => o.id === c.id)?.name ?? '',
          target: c.target,
          active: c.active,
        })),
        state,
        period: periodState(history, date, today, settings),
        target: special.override?.target ?? schedule?.target ?? null,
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

  /** Goals with what the Goals screen needs to manage them. */
  async function loadManaged(today: PlannerDate) {
    const rows = [];
    for (const goal of await listGoals()) {
      const versions = await db.schedules.where({ goalId: goal.id }).toArray();
      const pauses = await db.pauses.where({ goalId: goal.id }).toArray();
      rows.push({
        goal,
        category: await categoryName(goal.categoryId),
        // The newest version, which may only start later.
        schedule: versions.find((v) => !v.deletedAt && v.effectiveTo === null),
        paused: pauses.some((p) => !p.deletedAt && (!p.endsOn || p.endsOn >= today)),
      });
    }
    return rows;
  }

  /** Runs one change to a goal together with its audit event. */
  async function changeGoal(
    goalId: string,
    action: string,
    settings: TimeSettings,
    now: Date,
    work: (goal: Goal, today: PlannerDate) => Promise<unknown>,
  ) {
    const tables = [db.goals, db.schedules, db.pauses, db.events, db.categories];
    await db.transaction('rw', tables, async () => {
      const goal = await db.goals.get(goalId);
      if (!goal || goal.deletedAt) throw new Error('Goal not found');
      const today = plannerDate(now, settings);
      const result = await work(goal, today);
      await audit(now, 'goal', goalId, today, action, goal, result);
    });
  }

  const touch = (row: Meta, now: Date) => ({
    version: row.version + 1,
    updatedAt: now.toISOString(),
  });

  /** The title changes at once. A new target waits, so today and the past stay as they were. */
  const editGoal = (
    goalId: string,
    edit: {
      title: string;
      target: number | null;
      cadence?: Cadence;
      category?: string;
      icon?: string;
      colorToken?: string;
    },
    settings: TimeSettings,
    now: Date,
  ) =>
    changeGoal(goalId, 'edit', settings, now, async (goal, today) => {
      const title = edit.title.trim();
      if (!title || title.length > 100) throw new Error('Title needs 1 to 100 characters');
      const { category, icon, colorToken } = edit;
      const look = {
        ...(category !== undefined && { categoryId: await categoryFor(category, now) }),
        ...(icon && { icon }),
        ...(colorToken && { colorToken }),
      };
      await db.goals.update(goalId, { title, ...look, ...touch(goal, now) });
      const versions = (await db.schedules.where({ goalId }).toArray()).filter((v) => !v.deletedAt);
      const newest = versions.find((v) => v.effectiveTo === null);
      if (!newest) return { title, ...look };
      const cadence = edit.cadence ?? newest.cadence;
      const target = edit.target;
      const same = (v: typeof newest) =>
        v.target === target && JSON.stringify(v.cadence) === JSON.stringify(cadence);
      if (same(newest)) return { title, ...look };
      if (newest.target !== null && !(target && target > 0)) {
        throw new Error('Target must be above zero');
      }
      // Drop changes that have not started, then start again from today's rules.
      const live = scheduleOn({ schedules: versions }, today) ?? newest;
      for (const v of versions.filter((v) => v.effectiveFrom > today)) {
        await db.schedules.update(v.id, { deletedAt: now.toISOString(), ...touch(v, now) });
      }
      if (same(live)) {
        await db.schedules.update(live.id, { effectiveTo: null, ...touch(live, now) });
        return { title, ...look, target, cadence };
      }
      // Wait until both the old and the new kind of schedule can change cleanly.
      const [a, b] = [live.cadence.type, cadence.type].map((type) =>
        editStartsOn(today, type, settings.weekStartsOn),
      ) as [PlannerDate, PlannerDate];
      const from = a > b ? a : b;
      await db.schedules.update(live.id, { effectiveTo: addDays(from, -1), ...touch(live, now) });
      await db.schedules.add({
        ...live,
        ...meta(now),
        effectiveFrom: from,
        effectiveTo: null,
        cadence,
        target,
      });
      return { title, ...look, target, cadence, from };
    });

  /** A pause starts tomorrow, because it cannot protect a day already under way. */
  const setPaused = (goalId: string, paused: boolean, settings: TimeSettings, now: Date) =>
    changeGoal(goalId, paused ? 'pause' : 'resume', settings, now, async (_goal, today) => {
      const open = (await db.pauses.where({ goalId }).toArray()).filter(
        (p) => !p.deletedAt && (!p.endsOn || p.endsOn >= today),
      );
      if (paused && open.length === 0) {
        await db.pauses.add({
          ...meta(now),
          goalId,
          startsOn: addDays(today, 1),
          endsOn: null,
          approvedAt: now.toISOString(),
        });
      }
      if (!paused) {
        for (const pause of open) {
          const change =
            pause.startsOn >= today
              ? { deletedAt: now.toISOString() }
              : { endsOn: addDays(today, -1) };
          await db.pauses.update(pause.id, { ...change, ...touch(pause, now) });
        }
      }
      return { paused };
    });

  const archiveGoal = (goalId: string, settings: TimeSettings, now: Date) =>
    changeGoal(goalId, 'archive', settings, now, async (goal, today) => {
      await db.goals.update(goalId, { archivedOn: today, ...touch(goal, now) });
      return { archivedOn: today };
    });

  /** Hides the goal. Its records are kept. */
  const deleteGoal = (goalId: string, settings: TimeSettings, now: Date) =>
    changeGoal(goalId, 'delete', settings, now, async (goal) => {
      await db.goals.update(goalId, { deletedAt: now.toISOString(), ...touch(goal, now) });
      return null;
    });

  /** A rest day must be planned before it starts, or it would protect nothing. */
  async function planRest(
    goalId: string | null,
    date: PlannerDate,
    settings: TimeSettings,
    now: Date,
  ) {
    const today = plannerDate(now, settings);
    if (!(date > today)) throw new Error('A rest day must be in the future');
    await db.transaction('rw', [db.restDays, db.events], async () => {
      const rest = {
        ...meta(now),
        goalId,
        startsOn: date,
        endsOn: date,
        approvedAt: now.toISOString(),
      };
      await db.restDays.add(rest);
      await audit(now, 'restDay', rest.id, date, 'create', null, rest);
    });
  }

  /** Only a rest day that has not started can be removed, so history stays as it was. */
  async function cancelRest(id: string, settings: TimeSettings, now: Date) {
    await db.transaction('rw', [db.restDays, db.events], async () => {
      const rest = await db.restDays.get(id);
      if (!rest || !(rest.startsOn > plannerDate(now, settings))) {
        throw new Error('This rest day cannot be removed');
      }
      await db.restDays.update(id, {
        deletedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        version: rest.version + 1,
      });
      await audit(now, 'restDay', id, rest.startsOn, 'delete', rest, null);
    });
  }

  const listRests = (today: PlannerDate) =>
    db.restDays.filter((r) => !r.deletedAt && r.startsOn > today).sortBy('startsOn');

  /** Re-judges saved days after a special day changes their target. */
  async function rejudge(
    goalId: string,
    from: PlannerDate,
    to: PlannerDate,
    settings: TimeSettings,
  ) {
    const history = await loadHistory(goalId);
    const logs = await db.logs
      .where({ goalId })
      .filter((l) => l.localDate >= from && l.localDate <= to)
      .toArray();
    for (const log of logs) {
      const target =
        specialOn(history, log.localDate, settings).override?.target ??
        scheduleOn(history, log.localDate)?.target ??
        null;
      const entries = await db.entries.where({ goalLogId: log.id }).toArray();
      const total = entries.reduce((sum, e) => sum + (e.deletedAt ? 0 : e.value), 0);
      const items = await db.logItems.where({ goalLogId: log.id }).toArray();
      const reached =
        log.markedDoneAt !== null ||
        (target !== null && total >= target) ||
        (items.length > 0 && items.every((item) => item.completedAt !== null));
      await db.logs.update(log.id, {
        targetSnapshot: target,
        status: reached ? 'completed' : log.skippedAt ? 'skipped' : 'open',
        completedAt: reached ? (log.completedAt ?? log.updatedAt) : null,
        version: log.version + 1,
      });
    }
  }

  /** Special days start today or later, so finished days are never rewritten. */
  async function addSpecialDay(
    input: {
      name: string;
      startsOn: PlannerDate;
      endsOn: PlannerDate;
      goalId: string;
      active: boolean;
      target: number | null;
    },
    settings: TimeSettings,
    now: Date,
  ) {
    const name = input.name.trim().slice(0, 100);
    const { startsOn, endsOn, goalId, active, target } = input;
    if (!name || !(startsOn >= plannerDate(now, settings)) || !(endsOn >= startsOn)) {
      throw new Error('Check the name and dates');
    }
    if (target !== null && !(target > 0)) throw new Error('Target must be above zero');
    await db.transaction('rw', db.tables, async () => {
      if (!(await db.goals.get(goalId))) throw new Error('Goal not found');
      const day = { ...meta(now), name, startsOn, endsOn };
      await db.specialDays.add(day);
      const change = {
        ...meta(now),
        specialDayId: day.id,
        goalId,
        active,
        target,
        approvedAt: now.toISOString(),
      };
      await db.overrides.add(change);
      await rejudge(goalId, startsOn, endsOn, settings);
      await audit(now, 'specialDay', day.id, startsOn, 'create', null, { day, change });
    });
  }

  /** Only a special day that has not started can be removed. */
  async function removeSpecialDay(id: string, settings: TimeSettings, now: Date) {
    await db.transaction('rw', db.tables, async () => {
      const day = await db.specialDays.get(id);
      if (!day || !(day.startsOn > plannerDate(now, settings))) throw new Error('Already started');
      await db.specialDays.update(id, {
        deletedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        version: day.version + 1,
      });
      await audit(now, 'specialDay', id, day.startsOn, 'delete', day, null);
    });
  }

  async function resolveConflict(
    goalId: string,
    date: PlannerDate,
    overrideId: string,
    settings: TimeSettings,
    now: Date,
  ) {
    await db.transaction('rw', db.tables, async () => {
      await db.resolutions.put({
        ...meta(now, `${goalId}:${date}`),
        goalId,
        localDate: date,
        overrideId,
      });
      await rejudge(goalId, date, date, settings);
      await audit(now, 'goal', goalId, date, 'resolveSpecialDay', null, { overrideId });
    });
  }

  const listSpecialDays = async (today: PlannerDate) =>
    (await db.specialDays.filter((d) => !d.deletedAt && d.endsOn >= today).toArray()).sort((a, b) =>
      a.startsOn.localeCompare(b.startsOn),
    );

  return {
    addSpecialDay,
    removeSpecialDay,
    resolveConflict,
    listSpecialDays,
    planRest,
    cancelRest,
    listRests,
    createGoal,
    listGoals,
    recordLog,
    loadHistory,
    loadDay,
    loadManaged,
    editGoal,
    setPaused,
    archiveGoal,
    deleteGoal,
  };
}
