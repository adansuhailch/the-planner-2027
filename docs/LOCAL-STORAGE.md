# Local storage (Phase 2, step 2)

Code: `frontend/src/offline/`. Data is kept in IndexedDB through Dexie.

- `db.ts`: tables and record types (schema version 1).
- `repository.ts`: create and list goals, record progress, load a goal's history. Each change and its audit event are saved in one transaction.

New packages: `dexie` (approved storage library), `uuid` (record IDs that also work over plain HTTP on a local network), `fake-indexeddb` (tests only).

`markedDoneAt` is added to goal logs, beyond the database plan, so that a goal marked done by hand stays different from one that reached its target.

## Managing goals

Title and target can be edited (a new target starts with the next day or period). Goals can be paused from tomorrow, resumed, archived or deleted. Deleting hides a goal and keeps its records.

## Backup

The More screen downloads all tables, including the audit trail, as versioned JSON. The file is not encrypted. Restoring checks the file, shows a preview and replaces all data in one transaction. Merging is not built.

## Not built yet

Editing checklist items, restoring an archived goal, time settings.

The app uses the device's timezone, a midnight day start and Monday weeks.

## Installable app (step 4)

`vite-plugin-pwa` builds the manifest and a service worker that caches the app for offline launch. An update waits until the user accepts it or closes all app windows. `frontend/vercel.json` lets every screen address load on Vercel.

## Rest days and past days

Single rest days are planned on the More screen, for one goal or all, and only for a future date. The Today screen can show and correct any earlier date; goals appear from the day they were created.

## Categories, icons and colours

Each goal can have one category (typed by name), an icon and a colour. Renaming and deleting categories are not built.

## Schedule changes and app updates

How often a goal repeats can be changed. It starts with the next day, week or month, whichever the old and new schedules both need. When a new app version is ready, a message offers to load it; it checks on opening, on returning to the app and hourly.

## Streaks and badges (Phase 3, first part)

Moved ahead of the rest of Phase 2 with the user's approval. Streaks are rebuilt from history. Badges are stored (schema version 2) and never removed. All goals count towards the consistency streak.

Not built: choosing which goals count, special days, and remembering past timezone changes. A goal that changes between daily, weekly and monthly starts its own streak afresh.

## Calendar (Phase 4, first part)

A month view built from history, with each day's goals and a link to correct past days. Deleted goals are not shown. Special days are not built.

## Analytics (Phase 5, first part)

Day, week, month and year reports with the PRD FR-10 formulas: completion rate, counts, perfect days, trend, totals and per-goal results. Not built: best weekday, a single-goal report view, task completion and an achievement timeline. Deleted goals are left out.

## Tasks and daily notes

Schema version 3. Both are on the Today screen and included in backups. An unfinished task stays on today's list after its due date. Task time is stored as local clock time. Note text is left out of the audit trail. Not built: special-day links, reminders and task completion in analytics.

## Special days

Schema version 4. A named date range changes one goal: a different target, leave it out, or include it. It starts today or later; making a day easier only counts if added before that day. Clashes are chosen on the Today screen, otherwise the normal plan applies. Only unstarted special days can be removed. Weekly and monthly goals count an excluded day as unavailable.

Not built: several goal changes under one name, preferred time, linked tasks, editing a special day, and special-day marks on the calendar.

## Celebrations

A skippable full-screen reward appears after a streak grows or a badge unlocks, built with Motion and original stamp art. With reduced motion on, it shows without movement. No sound.

## App guide

A skippable seven-step tour opens on the first visit and from More. Whether it was seen is kept in localStorage, per browser.

## Focus timer

Time goals have a timer on Today. One runs at a time, is kept in localStorage, and saves to the day it was started. It counts at most 12 hours and makes no sound or notification.
