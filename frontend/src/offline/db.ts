import Dexie, { type EntityTable } from 'dexie';
import type { Break, Cadence, PlannerDate, TimeSettings } from '../lib/time/types';

/** Fields every record carries, so backup and later sync can work. */
export type Meta = {
  id: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type TrackingMode = 'completion' | 'quantity' | 'duration' | 'checklist';

export type Goal = Meta & {
  title: string;
  trackingMode: TrackingMode;
  categoryId: string | null;
  icon?: string; // optional: goals made earlier do not have these
  colorToken?: string;
  startsOn: PlannerDate;
  endsOn: PlannerDate | null;
  archivedOn: PlannerDate | null;
};
export type Schedule = Meta & {
  goalId: string;
  effectiveFrom: PlannerDate;
  effectiveTo: PlannerDate | null;
  cadence: Cadence;
  target: number | null; // seconds for duration goals
  unit: string | null;
};
export type ChecklistTemplate = Meta & {
  goalId: string;
  label: string;
  sortOrder: number;
  effectiveFrom: PlannerDate;
  effectiveTo: PlannerDate | null;
};
export type GoalLog = Meta & {
  goalId: string;
  localDate: PlannerDate;
  status: 'open' | 'completed' | 'skipped';
  markedDoneAt: string | null;
  skippedAt: string | null;
  completedAt: string | null;
  targetSnapshot: number | null;
  unitSnapshot: string | null;
  timezoneSnapshot: string;
  dayStartSnapshot: number;
};
export type LogItem = Meta & {
  goalLogId: string;
  templateItemId: string;
  labelSnapshot: string;
  sortOrder: number;
  completedAt: string | null;
};
export type ProgressEntry = Meta & { goalLogId: string; value: number; recordedAt: string };
export type Category = Meta & { name: string; icon: string | null; colorToken: string | null };
export type Pause = Meta & Break & { goalId: string };
export type RestDay = Meta & Break & { goalId: string | null }; // null means all goals
export type TimeSettingsRecord = Meta & TimeSettings & { effectiveFrom: PlannerDate };
export type ActivityEvent = {
  id: string;
  entityType: string;
  entityId: string;
  localDate: PlannerDate | null;
  action: string;
  before: unknown;
  after: unknown;
  occurredAt: string;
};

export type Achievement = { id: string; unlockedAt: string };

export type Task = Meta & {
  title: string;
  description: string;
  dueDate: PlannerDate | null;
  scheduledTime: string | null;
  priority: 'low' | 'medium' | 'high';
  completedOn: PlannerDate | null;
};
export type DailyNote = Meta & { content: string }; // id is the date

export type SpecialDay = Meta & { name: string; startsOn: PlannerDate; endsOn: PlannerDate };
export type SpecialChange = Meta & {
  specialDayId: string;
  goalId: string;
  active: boolean;
  target: number | null;
  approvedAt: string;
};
export type Resolution = Meta & { goalId: string; localDate: PlannerDate; overrideId: string };

export type PlannerDb = Dexie & {
  specialDays: EntityTable<SpecialDay, 'id'>;
  overrides: EntityTable<SpecialChange, 'id'>;
  resolutions: EntityTable<Resolution, 'id'>;
  tasks: EntityTable<Task, 'id'>;
  notes: EntityTable<DailyNote, 'id'>;
  achievements: EntityTable<Achievement, 'id'>;
  categories: EntityTable<Category, 'id'>;
  goals: EntityTable<Goal, 'id'>;
  schedules: EntityTable<Schedule, 'id'>;
  checklistTemplates: EntityTable<ChecklistTemplate, 'id'>;
  logs: EntityTable<GoalLog, 'id'>;
  logItems: EntityTable<LogItem, 'id'>;
  entries: EntityTable<ProgressEntry, 'id'>;
  pauses: EntityTable<Pause, 'id'>;
  restDays: EntityTable<RestDay, 'id'>;
  timeSettings: EntityTable<TimeSettingsRecord, 'id'>;
  events: EntityTable<ActivityEvent, 'id'>;
};

export function createDb(name = 'the-planner'): PlannerDb {
  const db = new Dexie(name) as PlannerDb;
  // Never edit a released version. Add version(2) with an upgrade instead.
  db.version(1).stores({
    categories: 'id',
    goals: 'id',
    schedules: 'id, goalId',
    checklistTemplates: 'id, goalId',
    logs: 'id, goalId, localDate',
    logItems: 'id, goalLogId',
    entries: 'id, goalLogId',
    pauses: 'id, goalId',
    restDays: 'id, goalId',
    timeSettings: 'id, effectiveFrom',
    events: 'id, occurredAt',
  });
  db.version(2).stores({ achievements: 'id' }); // existing data is kept
  db.version(3).stores({ tasks: 'id', notes: 'id' });
  db.version(4).stores({ specialDays: 'id', overrides: 'id, goalId', resolutions: 'id, goalId' });
  return db;
}
