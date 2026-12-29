import { goalStreak, overallStreak } from '../lib/streaks/streaks';
import { plannerDate } from '../lib/time/dates';
import type { TimeSettings } from '../lib/time/types';
import type { PlannerDb } from './db';
import type { createRepository } from './repository';

export const milestones = { 'week-7': 7, 'month-30': 30, 'days-100': 100, 'year-365': 365 };

type Repository = ReturnType<typeof createRepository>;

export async function loadProgress(
  db: PlannerDb,
  repository: Repository,
  settings: TimeSettings,
  now: Date,
) {
  const today = plannerDate(now, settings);
  const all = await db.goals.orderBy('id').toArray();
  const goals = [];
  for (const goal of all) {
    const history = await repository.loadHistory(goal.id);
    // A deleted goal keeps its past, but asks for nothing afterwards.
    if (goal.deletedAt) history.archivedOn ??= plannerDate(new Date(goal.deletedAt), settings);
    goals.push({ goal, history, streak: goalStreak(history, today, settings) });
  }
  const overall = overallStreak(
    goals.map((g) => g.history),
    today,
    settings,
  );
  return { goals: goals.filter((g) => !g.goal.deletedAt), overall };
}

/** Saves newly earned badges. An earned badge is never removed. */
export async function unlockBadges(
  db: PlannerDb,
  repository: Repository,
  settings: TimeSettings,
  now: Date,
) {
  const { overall } = await loadProgress(db, repository, settings, now);
  const earned: string[] = [];
  if (await db.logs.filter((log) => log.status === 'completed').first()) earned.push('first-step');
  for (const [id, days] of Object.entries(milestones)) {
    if (overall.longest >= days) earned.push(id);
  }
  earned.push(...overall.records.map((start) => `record:${start}`));

  return db.transaction('rw', [db.achievements, db.events], async () => {
    const fresh: string[] = [];
    for (const id of earned) {
      if (await db.achievements.get(id)) continue;
      const unlockedAt = now.toISOString();
      await db.achievements.add({ id, unlockedAt });
      await db.events.add({
        id: crypto.getRandomValues(new Uint32Array(4)).join('-'),
        entityType: 'achievement',
        entityId: id,
        localDate: plannerDate(now, settings),
        action: 'unlock',
        before: null,
        after: { unlockedAt },
        occurredAt: unlockedAt,
      });
      fresh.push(id);
    }
    return fresh;
  });
}
