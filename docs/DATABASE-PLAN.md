# Database Plan — PostgreSQL

**Status:** Logical schema proposal, not a migration to run yet.  
**ORM:** Prisma ORM (use matching current-version documentation at implementation time).

## 1. Database design principles

- PostgreSQL is the persistent cloud database once account/sync phases are implemented.
- IndexedDB is the local offline database on each device.
- Use UUID primary keys for user-owned entities so records can be created offline before reaching the server.
- Every user-owned table must include `userId` directly or be reachable through a parent whose ownership is checked by the API.
- Store local calendar dates as PostgreSQL `DATE` and absolute timestamps as `TIMESTAMPTZ`.
- Store the user's IANA timezone (for example, `Asia/Karachi`) in settings.
- Store activity history, not just totals. Analytics and streak summaries must be rebuildable.
- Use soft deletes for synced user-owned records where tombstones are needed.
- Use migrations for schema changes. Never use destructive reset commands on real user data.

## 2. Entity relationship overview

```mermaid
erDiagram
  USERS ||--|| USER_SETTINGS : has
  USERS ||--o{ DEVICES : registers
  USERS ||--o{ GOAL_CATEGORIES : owns
  USERS ||--o{ GOALS : owns
  GOALS ||--o{ GOAL_SCHEDULES : follows
  GOALS ||--o{ CHECKLIST_TEMPLATES : defines
  GOALS ||--o{ GOAL_LOGS : records
  GOAL_LOGS ||--o{ GOAL_LOG_ITEMS : contains
  GOAL_LOGS ||--o{ FOCUS_SESSIONS : may_include
  USERS ||--o{ TASKS : owns
  USERS ||--o{ SPECIAL_DAYS : creates
  SPECIAL_DAYS ||--o{ SPECIAL_DAY_OVERRIDES : changes
  GOALS ||--o{ SPECIAL_DAY_OVERRIDES : overridden_by
  USERS ||--o{ DAILY_NOTES : writes
  USERS ||--o{ USER_ACHIEVEMENTS : unlocks
  ACHIEVEMENT_DEFINITIONS ||--o{ USER_ACHIEVEMENTS : defines
  USERS ||--o{ STREAK_STATES : summarizes
  USERS ||--o{ SYNC_CHANGES : produces
  USERS ||--o{ SYNC_MUTATIONS : processes
```

## 3. Proposed tables

### 3.1 `users`

Account identity.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `email` | CITEXT or normalized VARCHAR | Unique, normalized lowercase |
| `passwordHash` | TEXT | Only a password hash; never plaintext |
| `emailVerifiedAt` | TIMESTAMPTZ nullable | Optional if email verification is selected |
| `createdAt` | TIMESTAMPTZ | Server timestamp |
| `updatedAt` | TIMESTAMPTZ | Server timestamp |
| `deletedAt` | TIMESTAMPTZ nullable | Account deletion workflow/tombstone if needed |

Use a unique index on normalized email. Do not expose password hashes in API responses.

### 3.2 `user_settings`

One-to-one with `users`.

| Column | Type | Notes |
|---|---|---|
| `userId` | UUID | Primary key and FK to users |
| `timezone` | VARCHAR(64) | IANA timezone; initial default may be `Asia/Karachi`, but user can change it |
| `locale` | VARCHAR(16) | UI locale |
| `weekStartsOn` | SMALLINT | 0–6, validate range |
| `theme` | VARCHAR(24) | `system`, `light`, `dark`, or supported custom theme |
| `overallStreakRule` | VARCHAR(32) | Versioned rule identifier; default rule is documented in PRD |
| `createdAt` / `updatedAt` | TIMESTAMPTZ | Audit timestamps |

### 3.3 `devices`

A signed-in browser/PWA installation registered for sync.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Device record ID |
| `userId` | UUID | Owner FK |
| `label` | VARCHAR(80) | User-editable label such as “Phone” |
| `lastSeenAt` | TIMESTAMPTZ nullable | Last API contact |
| `lastPulledCursor` | BIGINT nullable | Optional server-side cursor tracking |
| `createdAt` | TIMESTAMPTZ | Created timestamp |
| `revokedAt` | TIMESTAMPTZ nullable | Stop future sync from a removed device |

Do not use invasive fingerprinting to identify devices. Generate a random local device ID and let the user name/remove devices.

### 3.4 `goal_categories`

User-owned categories such as Study, Spiritual, Personal, and Projects. Optional seeded default categories can be created during onboarding.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `userId` | UUID | Owner FK |
| `name` | VARCHAR(50) | Required |
| `icon` | VARCHAR(64) nullable | Icon identifier, not arbitrary HTML |
| `colorToken` | VARCHAR(32) nullable | Design token reference |
| `sortOrder` | INTEGER | User-controlled order |
| `version` | INTEGER | Optimistic concurrency |
| `createdAt`, `updatedAt`, `deletedAt` | TIMESTAMPTZ | Soft deletion for sync |

Unique constraint: `(userId, normalizedName)` for active categories, if supported cleanly by the chosen migration/index strategy.

### 3.5 `goals`

A recurring or long-running personal goal/habit.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `userId` | UUID | Owner FK |
| `categoryId` | UUID nullable | Category FK; enforce same-user ownership in service layer |
| `title` | VARCHAR(100) | Required |
| `description` | TEXT nullable | Optional |
| `trackingMode` | ENUM/VARCHAR | `completion`, `quantity`, `duration`, `checklist` |
| `targetValue` | NUMERIC(12,2) nullable | Required for quantity/duration; not used for checklist count if template defines count |
| `unit` | VARCHAR(24) nullable | `lines`, `words`, `minutes`, etc. |
| `isStreakEligible` | BOOLEAN | Whether it contributes to streaks |
| `startsOn` | DATE | User-local date |
| `endsOn` | DATE nullable | User-local date |
| `status` | ENUM/VARCHAR | `active`, `paused`, `archived` |
| `sortOrder` | INTEGER | Dashboard ordering |
| `version` | INTEGER | Optimistic concurrency |
| `createdAt`, `updatedAt`, `deletedAt` | TIMESTAMPTZ | Audit and sync fields |

### 3.6 `goal_schedules`

One goal can have one or more schedule rules.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `goalId` | UUID | Parent goal FK |
| `cadence` | ENUM/VARCHAR | `daily`, `weekly`, `monthly`, `custom` |
| `interval` | SMALLINT | Positive interval, default 1 |
| `weekdays` | SMALLINT[] nullable | Values 0–6; define 0 consistently (recommended Sunday) |
| `daysOfMonth` | SMALLINT[] nullable | Validate each day and define month-end behavior |
| `startsOn` | DATE | Local calendar date |
| `endsOn` | DATE nullable | Local calendar date |
| `preferredTime` | TIME nullable | Wall-clock time in user's timezone |
| `timezone` | VARCHAR(64) | Timezone used to interpret preferred time/rule |
| `version` | INTEGER | Sync concurrency |
| `createdAt`, `updatedAt`, `deletedAt` | TIMESTAMPTZ | Audit/sync |

Do not store arbitrary unvalidated recurrence strings. The MVP should support a deliberately small set of recurrence rules.

### 3.7 `checklist_templates`

Reusable checklist items for a checklist-mode goal (for example, five prayer names).

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `goalId` | UUID | Parent goal FK |
| `label` | VARCHAR(80) | Required |
| `sortOrder` | INTEGER | Display order |
| `isActive` | BOOLEAN | Whether new daily logs should include it |
| `createdAt`, `updatedAt` | TIMESTAMPTZ | Audit timestamps |

### 3.8 `goal_logs`

The central activity history. Recommended: one aggregated log per goal per local calendar date, with child rows for checklist items and optional focus sessions.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `goalId` | UUID | Parent goal FK |
| `localDate` | DATE | The user's calendar date; unique per goal |
| `status` | ENUM/VARCHAR | `not_started`, `in_progress`, `completed`, `skipped` |
| `actualValue` | NUMERIC(12,2) nullable | Recorded quantity/duration amount; use a consistent unit from goal snapshot |
| `targetSnapshot` | NUMERIC(12,2) nullable | Target as it stood for this date |
| `unitSnapshot` | VARCHAR(24) nullable | Unit as it stood for this date |
| `note` | VARCHAR(500) nullable | Optional log-specific note |
| `completedAt` | TIMESTAMPTZ nullable | Absolute completion instant |
| `version` | INTEGER | Optimistic concurrency |
| `createdAt`, `updatedAt`, `deletedAt` | TIMESTAMPTZ | Audit/sync |

Unique constraint: `(goalId, localDate)` for active logs. Validate that the log belongs to the authenticated user through the parent goal.

### 3.9 `goal_log_items`

Daily checklist snapshot items. Copy the checklist label into the log item so changing a template later does not rewrite history.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `goalLogId` | UUID | Parent log FK |
| `templateItemId` | UUID nullable | Original template reference, optional |
| `labelSnapshot` | VARCHAR(80) | Historical display text |
| `sortOrder` | INTEGER | Display order |
| `completedAt` | TIMESTAMPTZ nullable | Null means incomplete |
| `version` | INTEGER | Sync concurrency |
| `createdAt`, `updatedAt`, `deletedAt` | TIMESTAMPTZ | Audit/sync |

### 3.10 `focus_sessions` (later phase)

Individual timer sessions, linked to a goal where applicable.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `userId` | UUID | Owner FK |
| `goalLogId` | UUID nullable | Parent daily log |
| `startedAt` | TIMESTAMPTZ | Absolute instant |
| `endedAt` | TIMESTAMPTZ nullable | Null while active |
| `durationSeconds` | INTEGER | Server-validated non-negative duration |
| `note` | VARCHAR(200) nullable | Optional |
| `version` | INTEGER | Sync concurrency |
| `createdAt`, `updatedAt`, `deletedAt` | TIMESTAMPTZ | Audit/sync |

### 3.11 `tasks`

One-off tasks (not recurring habits).

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `userId` | UUID | Owner FK |
| `specialDayId` | UUID nullable | Optional parent special day |
| `title` | VARCHAR(120) | Required |
| `description` | TEXT nullable | Optional |
| `dueDate` | DATE nullable | User-local date |
| `scheduledAt` | TIMESTAMPTZ nullable | Exact planned instant, if supplied |
| `priority` | ENUM/VARCHAR | `low`, `medium`, `high` |
| `status` | ENUM/VARCHAR | `open`, `completed`, `cancelled` |
| `completedAt` | TIMESTAMPTZ nullable | Completion instant |
| `version` | INTEGER | Optimistic concurrency |
| `createdAt`, `updatedAt`, `deletedAt` | TIMESTAMPTZ | Audit/sync |

### 3.12 `special_days`

A special date or date range with a user-defined name and context.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `userId` | UUID | Owner FK |
| `name` | VARCHAR(100) | Required |
| `description` | TEXT nullable | Optional |
| `startsOn`, `endsOn` | DATE | Local calendar dates; validate end >= start |
| `icon` | VARCHAR(64) nullable | Icon identifier |
| `colorToken` | VARCHAR(32) nullable | Design token |
| `version` | INTEGER | Sync concurrency |
| `createdAt`, `updatedAt`, `deletedAt` | TIMESTAMPTZ | Audit/sync |

### 3.13 `special_day_overrides`

Date/range-specific changes to an existing goal's target or preferred time. The original goal/schedule remains unchanged.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `specialDayId` | UUID | Parent special day FK |
| `goalId` | UUID | Goal being overridden |
| `targetValue` | NUMERIC(12,2) nullable | Temporary target |
| `preferredTime` | TIME nullable | Temporary local time |
| `isGoalActive` | BOOLEAN nullable | Optional include/exclude toggle |
| `version` | INTEGER | Sync concurrency |
| `createdAt`, `updatedAt`, `deletedAt` | TIMESTAMPTZ | Audit/sync |

### 3.14 `daily_notes`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `userId` | UUID | Owner FK |
| `localDate` | DATE | User-local date |
| `content` | TEXT | Private note |
| `version` | INTEGER | Optimistic concurrency |
| `createdAt`, `updatedAt`, `deletedAt` | TIMESTAMPTZ | Audit/sync |

Unique constraint: `(userId, localDate)` for active notes.

### 3.15 `achievement_definitions`

Global, seeded definitions shipped with the app. They are not user-owned.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID or stable text ID | Primary key; stable slug is useful |
| `slug` | VARCHAR(80) | Unique stable identifier |
| `title` | VARCHAR(100) | Display title |
| `description` | VARCHAR(240) | Display description |
| `criteriaType` | VARCHAR(50) | Explicit condition type |
| `criteriaConfig` | JSONB | Validated, versioned criteria configuration |
| `criteriaVersion` | INTEGER | Version number |
| `badgeAsset` | VARCHAR(120) | Local asset path or icon key |
| `isActive` | BOOLEAN | Available to unlock |

### 3.16 `user_achievements`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `userId` | UUID | Owner FK |
| `achievementSlug` | VARCHAR(80) | FK to stable definition slug |
| `criteriaVersion` | INTEGER | Criteria version earned |
| `unlockedAt` | TIMESTAMPTZ | Permanent earned timestamp |
| `evidence` | JSONB nullable | Minimal proof values, not sensitive notes |

Unique constraint: `(userId, achievementSlug, criteriaVersion)` to prevent duplicate unlocks.

### 3.17 `streak_states` (derived cache)

Optional cache for fast dashboard rendering. It is never the source of truth.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `userId` | UUID | Owner FK |
| `goalId` | UUID nullable | Null represents overall streak |
| `currentCount` | INTEGER | Rebuildable cache |
| `longestCount` | INTEGER | Rebuildable cache |
| `lastQualifiedDate` | DATE nullable | User-local date |
| `calculationVersion` | INTEGER | Allows rule changes/rebuilds |
| `updatedAt` | TIMESTAMPTZ | Cache timestamp |

Unique constraint: `(userId, goalId)` with a deliberate strategy for the overall `NULL` goal ID. Use a separate stable key or partial unique indexes if needed.

### 3.18 `sync_mutations` and `sync_changes` (sync phase)

`sync_mutations` records processed client mutation IDs to make retries idempotent. Unique constraint: `(userId, clientMutationId)`.

`sync_changes` is an ordered per-user change feed. Suggested fields: `id BIGSERIAL`, `userId`, `entityType`, `entityId`, `operation`, `entityVersion`, `payload JSONB` or a safe tombstone, `createdAt`. Index `(userId, id)`.

Avoid storing unnecessary copies of private content in sync logs. Define retention and cleanup rules before launch.

## 4. Indexes and constraints

Initial expected indexes:

- `users(normalizedEmail)` unique.
- `goals(userId, status, sortOrder)`.
- `goal_schedules(goalId, startsOn, endsOn)`.
- `goal_logs(goalId, localDate)` unique.
- `goal_logs(localDate)` for date-oriented reporting when paired with ownership access path.
- `tasks(userId, dueDate, status)`.
- `special_days(userId, startsOn, endsOn)`.
- `daily_notes(userId, localDate)` unique.
- `user_achievements(userId, unlockedAt)`.
- `sync_changes(userId, id)`.
- `sync_mutations(userId, clientMutationId)` unique.

Add indexes based on actual queries and `EXPLAIN` output rather than indexing every column.

## 5. Derived data rules

### Analytics

Calculate analytics from `goal_logs`, `goal_log_items`, `focus_sessions`, `tasks`, and schedule expectations. A cached aggregate may be added after measuring performance, but it must be reproducible from source records.

### Streaks

The streak engine reads:

- goal schedule for the user's local date,
- goal status/target snapshot,
- checklist completions when tracking mode is checklist,
- the user's timezone and streak preferences.

`streak_states` may cache the result. If history changes or a timezone/rule changes, recalculate the affected period. Preserve earned achievement records.

### Goal target history

Daily logs capture `targetSnapshot` and `unitSnapshot`. Editing a goal from 16 lines to 20 lines must not make last month's 16-line logs appear incomplete.

## 6. Data types and timezone conventions

- `DATE` means a date on the user's calendar, not midnight UTC.
- `TIMESTAMPTZ` means an absolute instant.
- `TIME` for preferred recurring wall-clock times must always be interpreted with an IANA timezone.
- Store the IANA timezone in `user_settings` and snapshot the timezone used to interpret a scheduled item if historical correctness requires it.
- When the user changes timezone, do not rewrite historical local dates. Apply the new timezone to future scheduling unless the user explicitly chooses otherwise.
- Test local midnight boundaries and timezone changes.

## 7. Migration order by phase

Do not create every table in the first migration.

- **Phase 2:** local Dexie schema for categories, goals, schedules, logs, checklist templates/log items, tasks, special days/overrides, daily notes.
- **Phase 3:** achievement definitions/unlocks and streak calculation state (local first).
- **Phase 5:** analytics query layer and optional aggregate cache only if measurements justify it.
- **Phase 6:** cloud tables for users/settings and user-owned records; migrations and ownership constraints.
- **Phase 7:** devices, sync mutations, sync changes, tombstone support, versions.
- **Phase 8:** push subscriptions if notifications are implemented.

## 8. Important implementation cautions

- Prisma enum/type support and generated-client configuration can change between major versions. Follow the docs for the installed version.
- Validate same-user ownership for foreign-key relationships in the service layer or use a schema strategy that enforces it. A valid foreign key alone does not guarantee two related rows belong to the same user.
- Avoid `ON DELETE CASCADE` behavior that unexpectedly destroys synced history. Design explicit deletion/retention flows.
- Add a tested export format before relying on cloud storage as the only copy.
- Never store streak counter values as the sole evidence of a streak.
