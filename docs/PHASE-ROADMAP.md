# The Planner 2027 — Phase Roadmap

Phases are ordered by dependency, not by calendar deadline. Each phase has an approval gate. A phase is not complete merely because code was generated; its acceptance criteria must pass.

| Phase | Name | Main deliverable | Depends on |
|---|---|---|---|
| 0 | Product planning and architecture | Approved PRD, architecture, database plan, workflow | Product decisions |
| 1 | Design system and UI shell | Original Special Neo-Brutalist responsive shell | Phase 0 |
| 2 | Local-first core planner | Time engine, goals, logs, schedule and override rules, tasks, notes, export/restore, offline shell, basic installability | Phase 1 |
| 3 | Streaks and achievements | Deterministic streak engine and badge collection | Phase 2 |
| 4 | Calendar and special days | Calendar screens, special-day creation and conflict resolution | Phases 2–3 |
| 5 | Analytics | Daily/weekly/monthly/yearly analytics | Phases 2–4 |
| 6 | Custom backend and authentication | Express API, PostgreSQL, user accounts | Phase 0; Phases 1–5 stable |
| 7 | Multi-device synchronization | Retry-safe sync, conflict handling, account data merge | Phase 6 |
| 8 | PWA polish, reminders, animation | Install-experience polish, notifications fallback, polished motion | Phases 2–7 as relevant |
| 9 | Testing and launch | Security, accessibility, regression, backup/restore, release | All previous phases |

## January 2, 2027 checkpoint

A first usable offline planner, delivered inside Phase 2 (steps 1–4). It is not version 1.0 and does not complete Phase 2. Scope and release check: PRD section 4.1.1.

| Date | Work | Gate |
|---|---|---|
| December 29 | Documents, `frontend/` setup, visual directions | Approve documents; pick a direction |
| December 30 | Tokens, both themes, responsive shell | Approve Phase 1 |
| December 31 | Time engine, schedule rules with tests, local database | Review rules and tests |
| January 1 | Goals, four tracking modes, logs, pauses, rest days, Today; first Vercel deployment | Test on a phone |
| January 2 | Export and restore, offline shell, installability, fixes, release check, publish | Accept or hold |

If a check fails, the date or scope moves; the check stays. Decorative motion is cut first, and any further cut needs approval.

## Phase 0 acceptance checklist

- [ ] Product vision and MVP boundaries are understood.
- [ ] Four goal tracking modes are specified.
- [ ] Streak and achievement rules are explicit enough to test.
- [ ] Analytics metrics have meaningful definitions.
- [ ] Offline-first flow and account-linking behavior are specified.
- [ ] Sync protocol includes idempotency and conflict handling.
- [ ] Core database entities and timezone handling are planned.
- [ ] Privacy, security, export, and deletion expectations are documented.
- [ ] Claude workflow and approval gates are agreed.
- [ ] User approves Phase 0 before Phase 1 begins.

## Phase 1 acceptance checklist

- [ ] A visual direction is chosen from 2–3 original options.
- [ ] Design tokens and typography are documented.
- [ ] Light and dark themes pass contrast checks.
- [ ] Interface text is kept outside components.
- [ ] Lint, type-check, tests, and build pass.
- [ ] Mobile navigation and dashboard shell work.
- [ ] Tablet and desktop layouts are responsive.
- [ ] Keyboard focus and contrast are usable.
- [ ] Reduced-motion preference is respected.
- [ ] Visual direction is approved before feature logic begins.

## Phase 2 acceptance checklist

- [ ] User can create/edit/archive/delete goals locally.
- [ ] Completion, quantity, duration, and checklist modes work.
- [ ] Daily logs survive reload and browser restart.
- [ ] Daily, weekday, weekly, and monthly schedules work.
- [ ] Goal-specific and global rest days and goal pauses work.
- [ ] History is unchanged by later schedule or target edits.
- [ ] Special-day override conflicts are detected.
- [ ] Tasks and daily notes work.
- [ ] User can export local data and restore it on a clean install.
- [ ] Persistent storage is requested and refusal is handled.
- [ ] Web app manifest is valid, with app icons (192×192, 512×512, maskable) and `standalone` display.
- [ ] The app can be installed or added to the Home Screen on an Android phone.
- [ ] The installed app opens standalone, without the browser address bar.
- [ ] Cached PWA shell launches offline after first successful load/install, with local data intact.
- [ ] Offline UI clearly indicates current connectivity and local persistence.

## Phase 3 acceptance checklist

- [ ] Per-goal streaks follow schedule rules.
- [ ] Overall streak follows the user's configured rule.
- [ ] Non-scheduled days are handled correctly.
- [ ] Historical edits recalculate affected streaks.
- [ ] Milestone badges unlock once and remain in collection.
- [ ] Timezone and daylight-boundary tests pass.
- [ ] Animation never hides or delays the completion action.

## Phase 4 acceptance checklist

- [ ] Day/week/month calendar views work.
- [ ] Schedules can be edited from the calendar.
- [ ] Special days can be created and override conflicts resolved.
- [ ] Special days can override a goal without changing its normal schedule.
- [ ] Override dates and expiry behavior are correct.

## Phase 5 acceptance checklist

- [ ] Daily/weekly/monthly/yearly reports match source records.
- [ ] Scheduled, unscheduled, skipped, paused, and incomplete days are distinguished.
- [ ] Goal-level and overall statistics have documented definitions.
- [ ] Charts remain readable on mobile.

## Phase 6 acceptance checklist

- [ ] Registration/sign-in/sign-out work.
- [ ] Passwords are securely hashed.
- [ ] User A cannot read or modify User B's data.
- [ ] API input validation and rate limits are present.
- [ ] Migrations run against a clean development database.
- [ ] Secrets are absent from Git history and frontend bundles.

## Phase 7 acceptance checklist

- [ ] Two devices can sync the same account.
- [ ] Offline changes sync after reconnection.
- [ ] Retrying a mutation does not duplicate records.
- [ ] Conflict behavior is explicit and no data is silently overwritten.
- [ ] Local-only data can be merged into an account safely.
- [ ] Device revocation stops future synchronization.

## Phase 8 acceptance checklist

- [ ] The polished install experience works on tested supported browsers beyond the Android baseline from Phase 2.
- [ ] Service-worker updates do not discard pending local writes.
- [ ] Notifications are permission-based and have in-app fallback.
- [ ] Reduced-motion mode is tested.
- [ ] Animation performance is acceptable on mid-range phones.

## Phase 9 acceptance checklist

- [ ] Full regression suite passes.
- [ ] Offline and multi-device scenarios pass.
- [ ] Security and authorization checks pass.
- [ ] Backup restoration has been tested.
- [ ] Data export/import works on a clean install.
- [ ] Accessibility and mobile QA are complete.
- [ ] Production monitoring and rollback plan exist.
