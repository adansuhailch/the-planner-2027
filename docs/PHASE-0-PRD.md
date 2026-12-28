# Phase 0 — Product Requirements Document

**Product:** The Planner 2027  
**Document status:** Draft for user review  
**Product type:** Mobile-first, offline-first personal planner and habit/goal manager  
**Primary slogan:** Build consistency. Own your progress.

## 1. Product vision

The Planner helps a person organize the commitments that matter to them: daily habits, spiritual routines, learning, personal projects, one-off tasks, schedules, and long-term goals. It should make progress visible and satisfying without shaming the user for missed days.

It is not merely a to-do list. It combines goal tracking, schedule planning, consistency streaks, achievement badges, calendar history, analytics, personal notes, and optional multi-device synchronization.

## 2. Target user and core scenario

The initial target is an individual who wants to manage different kinds of goals in one place. Example goals include:

- Read a chosen number of Quran lines each day.
- Track five daily prayers individually.
- Spend 30 minutes coding.
- Learn a chosen number of Chinese vocabulary words.
- Complete school, personal, or project tasks.

These are examples, not hard-coded categories. Users must be able to create their own goals and tracking methods.

## 3. Product principles

1. **Flexible:** users control goals, targets, frequency, timing, and categories.
2. **Encouraging:** streaks and achievements motivate without guilt, shame, or punitive language.
3. **Offline-first:** core data entry and review work without internet.
4. **Sync-capable:** an account can synchronize records across a user's devices.
5. **Evidence-based progress:** analytics and achievements use saved activity records.
6. **Accessible:** readable contrast, keyboard operation, labels, touch-friendly controls, and reduced-motion support.
7. **Private:** private notes and activity are not public; no third-party behavioral tracking by default.
8. **Ownable:** the user can export, restore, and delete their data.
9. **Distinctive:** original Special Neo-Brutalism visual language.
10. **Year-independent:** the app supports future years and retains historical data.

## 4. Product scope

### 4.1 Core MVP (local-first)

- Daily dashboard.
- Goal and habit creation, editing, pausing, archiving, and deletion.
- Goal categories and custom icons/accent colors.
- Tracking modes: simple completion, quantity, duration, and checklist.
- Daily activity logs and historical review.
- Goal frequency and scheduled days.
- Calendar with daily, weekly, and monthly views.
- One-off tasks with due dates, priority, and optional time.
- Special days and date-specific goal/schedule overrides.
- Daily notes/journal.
- Per-goal streaks and a configurable overall consistency streak.
- Achievement definitions and permanent unlocked-badge history.
- Daily/weekly/monthly/yearly analytics, with clear definitions.
- IndexedDB local persistence.
- PWA app shell caching so the installed app can launch offline.
- Data export and import.

### 4.2 Account and cloud phase

- Account registration and sign-in.
- User profile and preferences.
- Secure server-side authorization.
- PostgreSQL persistence through the Express API.
- Local data migration/merge into the account without silent loss.
- Device registration and multi-device sync.
- Conflict detection and resolution.
- Cloud backup and restore.

### 4.3 Later enhancements

- Web Push reminders where supported and permission is granted.
- Focus timer and session tracking.
- More achievement sets and optional badge themes.
- Additional recurrence patterns.
- Optional calendar integrations only after separate approval.

### 4.4 Explicitly out of MVP scope

- AI coach, AI-generated goals, or AI-generated daily plans.
- Social feed, public profiles, leaderboards, friends, and public sharing.
- Payments, subscriptions, or monetization.
- Native iOS/Android applications.
- Guaranteed background reminders on every device/browser.
- Real-time collaborative editing by multiple people.
- Automatic external calendar integrations.

## 5. Functional requirements

### FR-01 — Dashboard

The Today screen shows the selected local date, daily progress, scheduled goals/tasks, upcoming items, quick-add actions, and an accessible summary of what remains. The progress calculation must be documented; the interface must not imply that every goal has equal importance unless that is the selected model.

### FR-02 — Custom goals

A user can create, edit, pause, archive, and delete a goal. A goal contains at least a title, optional description, category, tracking mode, target, unit where relevant, schedule, start date, optional end date, and optional reminder time.

Supported tracking modes:

- `completion`: mark the goal done or not done.
- `quantity`: record an amount against a target (for example, 16 lines or 10 words).
- `duration`: record time against a target (for example, 30 minutes).
- `checklist`: complete individual items (for example, five prayer checkboxes).

The user can edit the goal's schedule and target without rewriting historical logs. Each daily log retains a snapshot of the target/unit used that day so past completion remains interpretable.

### FR-03 — Frequency and scheduling

Goals support daily, selected weekdays, weekly target, monthly target, and custom schedules. A goal may have a preferred local time and reminder. Unscheduled days are not automatically treated as missed days.

The first implementation should support common patterns cleanly. Do not attempt to implement every possible calendar recurrence standard in the MVP.

### FR-04 — Daily activity logs

A user can record progress for a goal for a specific local calendar date. A log may be incomplete, in progress, completed, or intentionally skipped. A user can edit their own historical log; changes must update derived analytics and streaks.

### FR-05 — Tasks

One-off tasks can have a title, description, due date, optional scheduled time, priority, completion state, and optional link to a special day. Tasks are distinct from recurring goals/habits.

### FR-06 — Special days

A user can create a named special day or date range (for example, an exam day, project launch, Ramadan routine, or holiday schedule). A special day may add tasks, change a goal target/time for that date, or override the normal day layout. The ordinary goal definition must remain unchanged after the special day ends. The app must clearly show which schedule is active.

### FR-07 — Calendar and history

Users can browse day/week/month views, open a past date, and see its goals, logs, tasks, notes, and special-day context. Calendar indicators must be based on actual saved records and schedule expectations.

### FR-08 — Streaks

Streak rules must be deterministic, documented, testable, and timezone-aware.

- Each eligible goal can have its own streak.
- A per-goal streak advances when the goal's required target is met on a scheduled local date.
- A scheduled date on which the goal is not completed breaks that goal's active streak, unless the user has an enabled protection rule that applies.
- A non-scheduled date neither breaks nor increases that goal's streak.
- The overall consistency streak uses a user setting. Default rule: at least one selected streak-eligible goal is completed on a local date. Later, users may choose a stricter rule, such as all selected priority goals or a custom threshold.
- A date is evaluated in the user's configured IANA timezone, not the server's timezone.
- Historical logs are the source of truth. Current and longest streak values may be cached, but must be rebuildable from logs and schedules.
- Streak freezes/recovery are optional later features. If introduced, their use must be visible in history; they must not silently rewrite completed activity.
- Streaks never erase goal history or achievements when they break.

### FR-09 — Achievements and badges

Achievements unlock from explicit, testable conditions. Initial examples:

- First Step: complete the first goal log.
- 7-Day Warrior: maintain a qualifying seven-day consistency streak.
- 30-Day Consistency: maintain a qualifying 30-day streak.
- 100-Day Milestone: maintain a qualifying 100-day streak.
- 365-Day Milestone: maintain a qualifying 365-day streak.
- Personal Record: exceed the previous longest streak.

Achievement definitions have a stable identifier, title, description, icon/badge asset, criteria version, and optional rarity/tier. A user unlock is permanent even if the underlying streak later breaks. If a criteria definition changes, use a new criteria version; do not silently revoke a previously earned badge.

### FR-10 — Analytics

Analytics are mandatory, not an optional enhancement. The app should provide:

- Daily completion summary.
- Weekly and monthly trends.
- Yearly overview.
- Goal-specific completion rate.
- Scheduled-vs-completed counts.
- Quantity and duration totals where applicable.
- Current and longest streaks.
- Achievement timeline.
- Best consistency period/day, where statistically meaningful.
- Missed, skipped, and paused periods clearly distinguished.

All metrics need visible definitions. Do not label a day as a failure when a goal was not scheduled, paused, or intentionally skipped under a supported rule. Avoid misleading averages when there is insufficient data.

### FR-11 — Notes and journal

A user can create one daily note per local date in the MVP. Notes are private, editable, and included in export. Do not use note content for analytics or tracking.

### FR-12 — Offline behavior

The installed PWA can launch offline after its app shell has been cached. Core features—viewing and editing goals, recording logs, viewing cached calendar/history, tasks, and notes—must work without a network connection. Writes are saved locally first. The UI indicates offline status and pending sync status when an account is connected.

### FR-13 — Account and sync

Account features are introduced after the local-first MVP. On sign-in, the user can choose to merge or replace account data with local data using a clearly explained, non-destructive flow. Do not silently discard local data.

- Device writes are queued locally.
- Each client mutation has a unique idempotency key.
- Server validates ownership and record version.
- Sync is safe to retry.
- Conflict cases are visible and recoverable.
- Successful sync updates the local cache.
- A user can see last successful sync time and pending changes.

### FR-14 — Reminders

Users can configure reminders per goal/task. Browser notifications are permission-based and platform-dependent. The app must also show in-app reminders/agenda information. Never promise guaranteed background delivery on every device.

### FR-15 — Data ownership

The user can export data in a documented JSON format and import it with validation. The user can request account deletion and clear local data. Destructive actions require an explicit confirmation and clear explanation.

## 6. Non-functional requirements

### Performance

- Fast first render on common mid-range mobile devices.
- Avoid large animation bundles on initial load.
- Paginate or limit large historical queries.
- Analytics queries must be indexed and measured before optimization.
- Avoid blocking interactions while cloud sync runs.

### Reliability

- Local writes should be atomic where possible.
- Failed sync attempts must not delete local pending changes.
- Database migrations must be repeatable in development and safe for existing user data.
- Daily dates and streak calculations must have automated timezone tests.

### Security and privacy

- HTTPS in production.
- Passwords are never stored in plaintext; use a suitable modern password-hashing algorithm/library.
- Prefer secure, HttpOnly, SameSite cookies for browser sessions; never store long-lived authentication tokens in `localStorage`.
- Restrict CORS to known frontend origins.
- Apply server-side authorization to every user-owned resource.
- Validate request payloads and enforce length/range limits.
- Rate-limit authentication and sensitive endpoints.
- Use security headers, safe error messages, and careful logging.
- Store secrets in environment variables/secret manager, not in source control.
- Backups must be encrypted and restoration tested.

### Accessibility and motion

- All key actions available by keyboard and touch.
- Color is not the only way to communicate status.
- Provide visible focus styles and labels.
- Respect `prefers-reduced-motion`.
- Keep celebration animation brief and skippable.

### Compatibility

- Responsive mobile-first website.
- Support current stable evergreen browsers at implementation time.
- PWA installation and push-notification capabilities vary by browser and OS; provide graceful fallbacks.

## 7. Success criteria for v1.0

The release is not ready until all of the following are demonstrated:

1. A user can create and track all four goal types.
2. The planner can be closed/reopened offline and retain locally saved data after PWA app-shell caching is implemented.
3. A historical log edit correctly recalculates affected streaks and analytics.
4. Special-day overrides do not mutate the underlying normal schedule.
5. Achievement unlocks are deterministic and not duplicated.
6. Analytics distinguish scheduled, completed, skipped, paused, and unscheduled dates.
7. After account sync is implemented, two devices can make changes and synchronize without silent data loss.
8. Duplicate network retries do not duplicate logs or achievements.
9. Data export/import round-trips the user's data.
10. Mobile and desktop layouts pass the agreed manual test checklist.

## 8. Open product decisions to resolve before the relevant phase

These do not block the Phase 0 architecture, but must be decided before implementation of the related feature:

- Exact visual palette and final font pairing.
- Whether a goal can have multiple daily log entries or one aggregated daily log (recommended: one daily aggregate plus optional focus-session records).
- Overall streak rule options and defaults.
- Which achievements ship in the first badge collection.
- Whether daily notes support Markdown or plain text only (recommended MVP: plain text).
- Reminder channels and supported browsers/devices.
- Hosting provider, production domain, and backup policy.
