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
- Light and dark themes.
- IndexedDB local persistence, with a request for persistent browser storage.
- Pauses, and rest days for one goal or for all goals.
- PWA app shell caching so the installed app can launch offline.
- Data export, import, and restoration.

### 4.1.1 First usable checkpoint: January 2, 2027

This is a **Phase 2 checkpoint, not version 1.0**. January 1 is neither a start date nor a launch date. Quality, testing, and data safety are not traded for the date.

Included:

- Responsive Neo-Brutalist design system with light and dark themes.
- Dashboard (the Today screen).
- Goal creation, editing, pausing, archiving, and deletion.
- Goal categories, icons, and colours.
- Daily, selected-weekday, weekly, and monthly schedules.
- Rest days, both goal-specific and global.
- Completion, quantity, duration, and checklist tracking.
- Daily activity logs and historical editing.
- Local IndexedDB persistence and offline use.
- Basic PWA installability: web app manifest, app icons, standalone display mode, installation or Add to Home Screen on Android, and offline launch after installation.
- Data export and restoration.

Postponed, and still part of the product:

| Feature | Where it goes |
|---|---|
| Tasks and daily notes | Phase 2, after the checkpoint |
| Special-day override rules | Phase 2, after the checkpoint |
| Per-goal and overall streaks, achievement badges | Phase 3 |
| Calendar screens, special-day management | Phase 4 |
| Analytics | Phase 5 |
| User accounts, cloud backup | Phase 6 |
| Multi-device synchronization | Phase 7 |
| Push notifications, reminders, install-experience polish, advanced animation polish | Phase 8 |
| Full release testing | Phase 9 |

Release check for the checkpoint:

- Lint, type-check, unit tests, and build pass.
- The web app manifest sets the name, short name, start URL, scope, theme and background colours, and `standalone` display.
- App icons include 192×192, 512×512, and a maskable version.
- On an Android phone, the app can be installed or added to the Home Screen from the deployed HTTPS site.
- Opened from its icon, it runs standalone, without the browser address bar.
- After installation and one online load, it launches in airplane mode with data intact.
- An export restores correctly on a clean install.
- Keyboard, contrast, narrow-screen, and reduced-motion checks pass.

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

The Today screen shows the selected local date, daily progress, scheduled goals/tasks, upcoming items, quick-add actions, and an accessible summary of what remains. Today's progress is the number of required daily and weekday goals completed today divided by the number required today, shown as a count such as "3 of 5". Each goal has equal weight. Weekly and monthly goals show their period progress separately, and tasks are shown separately.

### FR-02 — Custom goals

A user can create, edit, pause, archive, and delete a goal. A goal contains at least a title, optional description, category, icon, colour, tracking mode, target, unit where relevant, schedule, start date, optional end date, and optional reminder time.

Supported tracking modes:

- `completion`: mark the goal done or not done.
- `quantity`: record an amount against a target (for example, 16 lines or 10 words).
- `duration`: record time against a target (for example, 30 minutes).
- `checklist`: complete individual items (for example, five prayer checkboxes).

The user can edit the goal's schedule and target without rewriting historical logs: each edit creates a new dated schedule version that applies from the next planner day, or the next week or month for period goals. New goals apply immediately. Each daily log retains a snapshot of the target/unit used that day so past completion remains interpretable.

### FR-03 — Frequency and scheduling

Goals support four schedule types:

- `daily`.
- `weekdays`: selected days of the week.
- `weekly`: a number of completed days per week.
- `monthly`: a number of completed days per month.

A goal may have a preferred local time and reminder. Unscheduled days are not treated as missed days. Custom intervals and day-of-month schedules come after the MVP.

A goal can be **paused**. A **rest day** can apply to one goal or to all goals. A pause or rest day protects history only if it was created before that planner day started.

### FR-04 — Daily activity logs

A user can record progress for a goal for a specific local calendar date. A log may be open, completed, or intentionally skipped.

Quantity and duration progress is stored as individual entries (for example +5, then +10) with unique client-generated IDs. Totals are calculated from the entries. A goal is completed when it is marked done, when its entries add up to the target, or when every checklist item for that day is ticked. A skipped goal that is then completed counts as completed.

A user can fill in or correct any date since the goal started. Corrections update derived analytics and streaks and are recorded in an audit trail.

### FR-05 — Tasks

One-off tasks can have a title, description, due date, optional scheduled time, priority, completion state, and optional link to a special day. Tasks are distinct from recurring goals/habits.

### FR-06 — Special days

A user can create a named special day or date range (for example, an exam day, project launch, Ramadan routine, or holiday schedule). A special day may add tasks, change a goal target/time for that date, or override the normal day layout. The ordinary goal definition must remain unchanged after the special day ends. The app must clearly show which schedule is active.

Special days may overlap. When two of them change the same goal on the same date in different ways, the user must choose one. If the conflict is still unresolved when the day ends, the normal schedule applies; the day is flagged and can be corrected. A change that makes a day easier (lower target or exclusion) protects history only if approved before the day started.

### FR-07 — Calendar and history

Users can browse day/week/month views, open a past date, and see its goals, logs, tasks, notes, and special-day context. Calendar indicators must be based on actual saved records and schedule expectations. Schedule and override logic is built in Phase 2; calendar screens are built in Phase 4.

### FR-08 — Streaks

Streak rules must be deterministic, documented, testable, and timezone-aware. A streak counts consecutive successful days, weeks, or months, and is always rebuildable from recorded history.

#### Planner date

1. Take the instant in UTC and convert it to clock time in the user's configured IANA timezone.
2. If that time is earlier than the day start, it belongs to the previous date.
3. Stored dates never change. A new timezone or day-start setting applies from the next planner day.
4. A date skipped entirely by travel is neutral.

The day starts at 00:00 by default and can be set up to 06:00. Weeks start on Monday by default. The user confirms the timezone detected from the device.

#### State of a goal on a day

Special-day overrides are applied first. Then the first matching row wins.

| State | When | Effect on streak |
|---|---|---|
| Out of range | Before start, after end, or archived | Neutral |
| Paused | Pause approved before the day began | Neutral |
| Rest | Planned rest approved before the day began | Neutral |
| Not scheduled | No schedule applies | Neutral |
| Completed | Target met | Advances |
| Skipped | Marked skipped by the user | Breaks when the day ends |
| Pending | Day still open | No change yet |
| Missed | Day ended, not completed | Breaks |

A completion on a rest or paused day is recorded and counts in totals, but stays neutral.

#### Weekly and monthly goals

- Eligible days are the days in the period that are in range and not paused or resting.
- Required days = the smaller of the target and the number of eligible days.
- The period succeeds as soon as completed days reach that number.
- An open period stays pending. A closed, unmet period breaks the streak.
- A period with no eligible days is neutral.
- Streaks count consecutive successful weeks or months.

#### Overall consistency streak

The user chooses which goals qualify. A change to that choice applies only from then on.

- A day is required when at least one qualifying daily or weekday goal is scheduled, and not paused or resting.
- A required day succeeds when any one qualifying goal is completed.
- A required day that ends with none completed breaks the streak.
- Other days are neutral. If only weekly or monthly goals qualify, there is no daily overall streak, and settings say so.

#### Corrections and history

Editing history recalculates every affected streak and writes an audit event. Unlocked badges stay. Streaks never erase goal history or achievements when they break. Deleting a goal keeps its past statistics; permanent erasure is a separate action.

#### Worked example

One daily goal over one week: completed, completed, rest, completed, skipped, completed, missed. The current streak after each day is 1, 2, 2, 3, 0, 1, 0. The longest streak is 3.

### FR-09 — Achievements and badges

Achievements unlock from explicit, testable conditions. Initial examples:

The first collection is the six below. Only Personal Record can be earned more than once. Back-filled history counts towards badges, and corrections never revoke an unlocked badge.

- First Step: complete the first goal log.
- 7-Day Warrior: maintain a qualifying seven-day consistency streak.
- 30-Day Consistency: maintain a qualifying 30-day streak.
- 100-Day Milestone: maintain a qualifying 100-day streak.
- 365-Day Milestone: maintain a qualifying 365-day streak.
- Personal Record: exceed the previous longest streak.

Achievement definitions have a stable identifier, title, description, icon/badge asset, criteria version, and optional rarity/tier. A user unlock is permanent even if the underlying streak later breaks. If a criteria definition changes, use a new criteria version; do not silently revoke a previously earned badge.

### FR-10 — Analytics

Analytics are mandatory, not an optional enhancement. The app provides daily, weekly, monthly, and yearly reports, goal-specific reports, quantity and duration totals, current and longest streaks, and an achievement timeline.

Rates are calculated from counts over closed days, never by averaging percentages. Paused, rest, and unscheduled days are left out of the denominator.

#### Counts

One **required goal-day** is one daily or weekday goal required on one closed day.

- `R` = required goal-days in the range.
- `C` = completed, `S` = skipped, `M` = missed.
- `R = C + S + M`.

Skipped days stay in `R` and are shown separately from missed days. If `R` is 0, show "—".

#### Formulas

| Metric | Formula |
|---|---|
| Completion rate | C ÷ R × 100, rounded to a whole percent |
| Today's progress | Required goals completed today ÷ required goals today |
| Daily report | Completion rate for that date |
| Weekly report | Sum of C ÷ sum of R over the user's week |
| Monthly report | Sum of C ÷ sum of R over the calendar month |
| Yearly report | The same over the calendar year, plus 12 monthly rates |
| Weekly/monthly goal success | Successful periods ÷ closed periods that required at least one day |
| Progress within a period | Completed days ÷ required days, capped at 100% |
| Perfect-day rate | Days with every required goal completed ÷ days with R above 0 |
| Quantity or duration total | Sum of entries that are not deleted, grouped by unit |
| Average per active day | Total ÷ days with at least one entry |
| Task completion | Completed tasks due in range ÷ tasks due in range, excluding cancelled |
| Trend | This period's rate minus the previous rate, in percentage points |
| Best weekday | Weekday with the highest pooled completion rate |

#### Rules

- A week or month counts in the report where its end date falls.
- Daily-goal rates and period-goal success rates are never blended into one number.
- Totals include activity on rest and unscheduled days, because they record work done.
- Trends appear only when both periods have at least 5 required goal-days.
- Best weekday appears only after at least 4 examples of each weekday compared.
- Goal-specific reports use the same formulas filtered to one goal.
- Do not label a day as a failure when a goal was not scheduled, paused, or resting.

Example: a week with 7 days, 1 rest day, 4 completed, 1 skipped, and 1 missed has R = 6 and a completion rate of 67%.

### FR-11 — Notes and journal

A user can create one daily note per local date in the MVP. Notes are private, editable, and included in export. Do not use note content for analytics or tracking.

### FR-12 — Offline behavior

The PWA is installable by the January 2 checkpoint (section 4.1.1). The installed PWA can launch offline after its app shell has been cached. Core features—viewing and editing goals, recording logs, viewing cached calendar/history, tasks, and notes—must work without a network connection. Writes are saved locally first. The UI indicates offline status and pending sync status when an account is connected. The app requests persistent browser storage and explains that the browser may refuse, so exports remain important.

### FR-13 — Account and sync

Account features are introduced after the local-first MVP. On sign-in, the user can choose to merge or replace account data with local data using a clearly explained, non-destructive flow. Do not silently discard local data.

- Device writes are queued locally.
- Each client mutation has a unique idempotency key.
- Server validates ownership and record version.
- Sync is safe to retry.
- Server changes have a stable per-user order, so a device cannot skip one.
- Two devices recording the same goal and date produce one daily record, not two.
- Conflict cases are visible and recoverable.
- Successful sync updates the local cache.
- A user can see last successful sync time and pending changes.

### FR-14 — Reminders

Users can configure reminders per goal/task. Browser notifications are permission-based and platform-dependent. The app must also show in-app reminders/agenda information. Never promise guaranteed background delivery on every device.

### FR-15 — Data ownership

The user can export data in a documented, versioned JSON format that includes the audit trail. Restoring validates the file, shows a preview, and then either replaces or merges, without leaving a half-restored state. The user can request account deletion and clear local data. Destructive actions require an explicit confirmation and clear explanation.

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

### Localization

English is the initial interface language. Interface text is kept outside components, and dates and numbers are formatted with the locale, so more languages can be added later.

### Themes and design reference

Light and dark themes are both required. Navigation is Today, Goals, Calendar, Progress, and More.

The visual reference is the [Snitch: Screen Time Control](https://play.google.com/store/apps/details?id=com.snitchscreentime.app) screenshots. The Planner takes their energy and creates an original identity:

- Heavy rounded display type with a readable body face.
- Thick dark outlines with offset hard shadows.
- Light cards on strong colour, and playful geometric shapes.
- Chunky controls with a visible pressed state.
- Progress shown as physical objects, always with a text count.
- Brief, skippable motivational feedback with a reduced-motion version.

Do not reuse Snitch's branding, layouts, illustrations, or assets, including its bubble jar, week-day circles, scalloped badge, or lime, cream, and purple palette combination. Two or three original directions are presented before palette and typography are locked.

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
11. Day-start, week-start, and timezone boundaries are covered by tests.
12. Conflicting special-day overrides are detected and resolved explicitly.
13. A restore on a clean install reproduces the exported data.

## 8. Open product decisions to resolve before the relevant phase

- Phase 1: the visual direction, palette, and font pairing (chosen from the 2–3 options).
- Phase 4: what "override the normal day layout" means for a special day.
- Phase 6: backend and database hosting, production domain, email service for password reset, session expiry and sign-out behaviour with unsent changes, and backup policy.
- Phase 8: reminder channels and supported browsers. Background push needs a server.

Daily notes are plain text in the MVP. Vercel is the proposed static host for the initial frontend.
