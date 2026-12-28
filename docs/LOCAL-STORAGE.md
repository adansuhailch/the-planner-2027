# Local storage (Phase 2, step 2)

Code: `frontend/src/offline/`. Data is kept in IndexedDB through Dexie.

- `db.ts`: tables and record types (schema version 1).
- `repository.ts`: create and list goals, record progress, load a goal's history. Each change and its audit event are saved in one transaction.

New packages: `dexie` (approved storage library), `uuid` (record IDs that also work over plain HTTP on a local network), `fake-indexeddb` (tests only).

`markedDoneAt` is added to goal logs, beyond the database plan, so that a goal marked done by hand stays different from one that reached its target.

## Not built yet (step 3)

Editing, archiving and deleting goals, categories, pauses, rest days, saving time settings, and logging progress on screen.

The Goals screen can create and list goals. It uses the device's timezone, a midnight day start and Monday weeks until settings are built.
