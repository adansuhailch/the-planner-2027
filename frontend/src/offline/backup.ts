import type { PlannerDb } from './db';

const FORMAT = 'the-planner-backup';
const VERSION = 1;

// The fields a row must have, per table: s = text, n = number, o = object.
const tables = {
  categories: 'name:s',
  goals: 'title:s trackingMode:s startsOn:s createdAt:s',
  schedules: 'goalId:s effectiveFrom:s cadence:o',
  checklistTemplates: 'goalId:s label:s effectiveFrom:s sortOrder:n',
  logs: 'goalId:s localDate:s status:s version:n',
  logItems: 'goalLogId:s templateItemId:s',
  entries: 'goalLogId:s value:n recordedAt:s',
  pauses: 'goalId:s startsOn:s approvedAt:s',
  restDays: 'startsOn:s approvedAt:s',
  timeSettings: 'effectiveFrom:s timeZone:s',
  events: 'entityId:s action:s occurredAt:s',
  achievements: 'unlockedAt:s',
  tasks: 'title:s priority:s version:n',
  notes: 'content:s version:n',
  specialDays: 'name:s startsOn:s endsOn:s',
  overrides: 'specialDayId:s goalId:s approvedAt:s',
  resolutions: 'goalId:s localDate:s overrideId:s',
} as const;

type TableName = keyof typeof tables;
const names = Object.keys(tables) as TableName[];

export type Backup = {
  format: typeof FORMAT;
  version: typeof VERSION;
  exportedAt: string;
  data: Record<TableName, Record<string, unknown>[]>;
};

export async function createBackup(db: PlannerDb, now: Date): Promise<Backup> {
  const data = {} as Backup['data'];
  // One read transaction, so the copy is from a single moment.
  await db.transaction('r', db.tables, async () => {
    for (const name of names) data[name] = await db.table(name).toArray();
  });
  return { format: FORMAT, version: VERSION, exportedAt: now.toISOString(), data };
}

/** A file can contain anything, so every row is checked before it is used. */
export function readBackup(text: string): Backup {
  const file = JSON.parse(text) as Backup;
  if (file?.format !== FORMAT || file.version !== VERSION) throw new Error('Not a backup file');
  const types = { s: 'string', n: 'number', o: 'object' } as const;
  for (const name of names) {
    // Older backups do not have the newer tables.
    if (
      ['achievements', 'tasks', 'notes', 'specialDays', 'overrides', 'resolutions'].includes(
        name,
      ) &&
      file.data
    )
      file.data[name] ??= [];
    const rows = file.data?.[name];
    if (!Array.isArray(rows)) throw new Error(`Missing table ${name}`);
    for (const row of rows) {
      const valid = `id:s ${tables[name]}`.split(' ').every((rule) => {
        const [field, type] = rule.split(':') as [string, keyof typeof types];
        const value = row?.[field];
        return value !== null && typeof value === types[type];
      });
      if (!valid) throw new Error(`Damaged row in ${name}`);
    }
  }
  return file;
}

/** Replaces everything. If any part fails, the old data stays as it was. */
export async function restoreBackup(db: PlannerDb, backup: Backup) {
  await db.transaction('rw', db.tables, async () => {
    for (const name of names) {
      await db.table(name).clear();
      await db.table(name).bulkAdd(backup.data[name]);
    }
  });
}
