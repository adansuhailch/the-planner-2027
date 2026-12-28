import type { TimeSettings } from '../lib/time/types';
import { createDb } from './db';
import { createRepository } from './repository';

/** The one database and repository the app uses. */
export const db = createDb();
export const repository = createRepository(db);

/** Defaults until the settings screen exists. */
export const deviceSettings = (): TimeSettings => ({
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  dayStartMinutes: 0,
  weekStartsOn: 1,
});
