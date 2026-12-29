import type { Override } from './overrides';

/** A calendar date written as 'YYYY-MM-DD'. These strings sort in date order. */
export type PlannerDate = string;

export type TimeSettings = {
  timeZone: string; // IANA name, for example 'Asia/Karachi'
  dayStartMinutes: number; // minutes after midnight, 0 to 360
  weekStartsOn: number; // 0 = Sunday, 1 = Monday
};

export type Cadence =
  | { type: 'daily' }
  | { type: 'weekdays'; weekdays: number[] } // 0 = Sunday
  | { type: 'weekly' | 'monthly'; times: number };

export type ScheduleVersion = {
  effectiveFrom: PlannerDate;
  effectiveTo: PlannerDate | null;
  cadence: Cadence;
  target?: number | null;
};

/** A pause or a rest day. `approvedAt` is a UTC instant. */
export type Break = { startsOn: PlannerDate; endsOn: PlannerDate | null; approvedAt: string };

export type GoalHistory = {
  startsOn: PlannerDate;
  endsOn: PlannerDate | null;
  archivedOn: PlannerDate | null;
  schedules: ScheduleVersion[];
  pauses: Break[];
  restDays: Break[]; // this goal's rest days and the global ones
  completed: ReadonlySet<PlannerDate>;
  skipped: ReadonlySet<PlannerDate>;
  overrides?: Override[];
  resolutions?: Record<PlannerDate, string>; // chosen override when two clash
};
