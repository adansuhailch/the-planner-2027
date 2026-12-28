# System Architecture

**Status:** Phase 0 proposal  
**Style:** modular monolith, local-first PWA, versioned REST API

## 1. Architecture goals

- Deliver a useful local-only planner before cloud features exist.
- Keep the frontend and backend cleanly separated.
- Make offline data entry reliable and sync retry-safe.
- Avoid premature microservices, event buses, queues, and complex deployment tooling.
- Keep the code understandable for a learner.

## 2. High-level system

The user has approved React, TypeScript, Vite, Express, PostgreSQL, Prisma ORM 7, IndexedDB through Dexie, and Motion. Changing them needs approval.

```mermaid
flowchart TB
  U[User: phone / tablet / desktop] --> PWA[React + TypeScript PWA]
  PWA --> UI[Feature UI and app state]
  UI --> LOCAL[Dexie / IndexedDB]
  LOCAL --> OUTBOX[Local mutation outbox]
  OUTBOX --> SYNC[Sync client]
  SYNC <-->|HTTPS REST API| API[Express 5 API]
  API --> AUTH[Authentication and authorization]
  API --> SERVICES[Feature services]
  SERVICES --> ORM[Prisma ORM]
  ORM --> DB[(PostgreSQL)]
  API --> CHANGELOG[Per-user sync change log]
  CHANGELOG --> SYNC
```

The browser's local IndexedDB store is used for immediate interaction and offline persistence. When online and signed in, the sync client exchanges queued mutations and remote changes with the API. PostgreSQL stores the account's shared data.

## 3. Technology decisions

### Frontend

- React + TypeScript.
- Vite for development/build tooling.
- npm, ESLint, Prettier, and Vitest. Playwright is added when complete user flows exist.
- React Router for screen navigation when routes are introduced.
- Dexie over IndexedDB for structured local storage and transactions.
- Custom CSS variables and CSS Modules for the original Neo-Brutalist design system.
- Lucide React for a consistent icon family.
- Recharts in the analytics phase.
- Motion is the primary animation library. GSAP and Rive are deferred until there is a demonstrated need.
- Vite PWA tooling/service worker for app-shell caching. Establish basic installability (manifest, icons, standalone display) and offline launch in Phase 2; defer install-experience polish and notification work to Phase 8.

Do not add a global state library on day one. Start with React state/context for small app-wide concerns. Add a state library only if real complexity appears. Keep IndexedDB as the durable local data store, not React state.

### Backend

- Node.js Active LTS at implementation time.
- Express 5 with TypeScript.
- REST endpoints under `/api/v1`.
- Feature modules: auth, users/settings, goals, goal logs, tasks, special days, notes, achievements, analytics, sync, devices.
- Zod or an equivalent schema validator for request validation. The backend owns validation and authorization.
- Central error middleware and structured logs with sensitive fields redacted.

### Database

- PostgreSQL.
- Prisma ORM 7 and migrations; use version 7 documentation. Do not upgrade to another major version without approval.
- UUIDs for application-facing record IDs.
- `DATE` for user-local calendar dates and `TIMESTAMPTZ` for absolute instants.
- Use numeric columns for quantities where exact decimals are useful; use integer seconds for duration sessions.

## 4. Modular monolith

The first release should be a modular monolith, not microservices. One Express API and one PostgreSQL database are enough. Organize by domain modules so modules can evolve without splitting services.

Suggested backend module shape:

```text
backend/src/modules/goals/
  goals.routes.ts
  goals.controller.ts
  goals.service.ts
  goals.repository.ts
  goals.schemas.ts
  goals.types.ts
  goals.test.ts
```

Do not force every tiny feature to have every file. Use the structure when it improves separation and testability.

## 5. Frontend data flow

### Local-first read/write

1. A screen reads its data from the local repository layer (Dexie).
2. A user action is validated in the UI for helpful feedback.
3. The mutation is committed to IndexedDB in a local transaction.
4. If signed in and online, the sync engine attempts to send it.
5. If offline or a request fails, the mutation stays in the outbox.
6. The UI shows pending sync state without blocking the user.

The app must not wait for the API before reflecting a normal local change.

A change, its audit event, and (from Phase 7) its outbox entry are written in one local transaction, so none can be saved without the others. Quantity and duration progress is added as individual entries; totals are calculated from them.

### Local database boundaries

React components must not call Dexie tables directly. Use feature repositories/services so the storage implementation can be tested and changed without rewriting UI components.

## 6. Sync protocol proposal

### Push

Each local mutation includes:

- `clientMutationId`: UUID generated once and reused for retries.
- `entityType` and `entityId`.
- `operation`: create, update, or delete.
- `baseVersion`: version last read from the server, where applicable.
- `payload`: validated fields for that operation.
- `clientCreatedAt`: diagnostic only; not trusted as canonical server time.

The server authenticates the account, checks record ownership, validates payloads, and processes each mutation transactionally. A `clientMutationId` unique per user makes retries idempotent.

### Pull

The server returns changes after the client's last stored cursor. The client applies each change in a local transaction and advances the cursor only after successful application.

### Ordering and duplicate prevention

- Each user has a sequence number, updated in the same transaction as the change it numbers. Pull cursors use it. A plain auto-increment is not used, because saves can finish out of number order.
- A goal log's ID is built from its goal ID and planner date (UUID v5), so two offline devices create the same record.
- Daily notes are identified by user and date.
- Progress entries keep their client-generated ID on every retry.

### Conflict handling

- Use integer `version` fields for mutable synced records.
- If a mutation's base version is stale, return a conflict response rather than silently overwriting newer data.
- Activity logs should be treated carefully: separate append-only focus sessions and checklist-item actions reduce overwrite collisions.
- For a conflict on a goal definition or note, preserve both copies or ask the user to choose. Do not silently lose text or targets.
- All synced records have a `version` and are soft-deleted.
- Soft-delete synced records with `deletedAt` tombstones until devices have had a chance to receive the deletion.
- Do not use device clocks as the only authority for ordering changes.

### Offline-first with account linking

A user may start without an account. When the account feature arrives, provide an explicit local-data migration flow. The user must be able to preview what will be merged and must never lose local data because sign-in happened on another device.

### Background Sync limitation

Background Sync support varies across browsers and operating systems. Use it as an enhancement only. Always retry sync when the app opens, when connectivity returns, and when the user manually requests sync. Do not promise that JavaScript will run continuously in the background.

## 7. API conventions

- Base path: `/api/v1`.
- JSON request/response bodies.
- Consistent error shape: `{ "error": { "code": "...", "message": "...", "details": [] } }` with no stack trace in production.
- Use pagination for history and sync feeds.
- Return server record `version` and canonical `updatedAt` for mutable synced records.
- Every endpoint that reads or changes user data derives user identity from the authenticated session; do not accept a trusted `userId` from the request body.
- Keep API contract documentation in `/docs` and update it with each endpoint.

Initial endpoint families (implement in later phases, not all in Phase 1):

```text
/api/v1/auth/*
/api/v1/me
/api/v1/goals
/api/v1/goals/:goalId/logs
/api/v1/tasks
/api/v1/special-days
/api/v1/daily-notes/:localDate
/api/v1/analytics/summary
/api/v1/achievements
/api/v1/sync/push
/api/v1/sync/pull
/api/v1/devices
```

## 8. Authentication and security proposal

- Use server-managed sessions with secure, HttpOnly, SameSite cookies where deployment topology permits.
- Do not keep long-lived access tokens in `localStorage`.
- If cookie authentication is used cross-origin, carefully configure credentials, exact CORS origins, SameSite/Secure settings, and CSRF protection.
- Hash passwords using a modern password-hashing library/algorithm. Never encrypt or store plaintext passwords.
- Rate-limit login, registration, password reset, and sensitive endpoints.
- Use HTTPS in production, security headers, input validation, and safe error handling.
- Keep authentication implementation isolated in the auth module; do not build custom cryptography.
- Database credentials and session secrets belong in environment variables or a secret manager.

The exact hosting topology and session library should be chosen before Phase 6, based on the selected deployment host and official current documentation.

## 9. PWA and offline behavior

### Core offline requirements

- Cache the app shell and static assets needed to launch.
- Provide a web app manifest with `standalone` display and app icons (192×192, 512×512, maskable), so the app can be installed on Android. Installation requires HTTPS.
- Keep goal/task/log/note data in IndexedDB.
- Never rely on Cache Storage as the database for user records.
- Handle offline/online state visibly.
- Retry queued changes safely.
- Add update notification behavior so a service-worker update does not unexpectedly discard a user's unsent work.
- Request persistent storage with `navigator.storage.persist()`, and handle refusal.
- Provide export and validated restore from Phase 2.

### Graceful limitations

- Push notifications, background sync, and precise background execution vary by platform.
- Local data remains available offline on the same browser/device, but it cannot magically appear on another device until synchronization succeeds.
- Clearing browser site data can remove local-only data; explain export and account backup options.

## 10. Observability and testing

- Unit and component tests with Vitest.
- Backend unit/integration tests with a test PostgreSQL database where practical.
- API tests for authentication, authorization, validation, idempotency, and conflicts.
- End-to-end tests with Playwright, once complete flows exist, for create goal → log activity → offline/reopen, and later sync.
- Time-engine tests around the day-start boundary, week start, daylight-saving transitions, and timezone changes.
- Streak and analytics tests that use the worked examples in the PRD.
- Do not log personal journal text, passwords, cookies, or complete activity payloads.

## 11. Deployment topology

The first production topology can be simple:

- Frontend static PWA hosted on Vercel (proposed), over HTTPS, for the initial frontend deployment.
- Express API hosted as a Node service.
- PostgreSQL hosted separately (managed PostgreSQL is acceptable; the Express backend remains custom-owned code).
- HTTPS for all production services.
- Scheduled automated database backups with tested restoration.

A custom backend does not require personally administering a database server. A managed PostgreSQL service can reduce maintenance while preserving control over the application API and schema.

## 12. Architecture decisions to keep deferred

Do not select these prematurely:

- Backend and database hosting, and the production domain. The app and API should share one domain.
- Push service provider.
- Real-time WebSocket updates (REST sync is sufficient initially).
- Redis, job queues, or microservices.
- Third-party calendar integrations.
- Advanced recurrence standards.
- Social or team features.

## 13. Time engine

One shared module of pure functions answers every date question: planner date, week and month boundaries, and the state of a goal on a day. Screens, streaks, and analytics all use it, so they cannot disagree.

Its inputs are dated records: schedule versions, pauses, rest days, approved special-day overrides, and time settings. It reads no clock of its own; the current instant is passed in, which makes it testable. The rules are in PRD FR-08.
