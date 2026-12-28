# Claude Implementation Workflow

This workflow is designed to keep Claude focused, the code reviewable, and the user involved in learning and decisions.

## 1. First message to Claude: Phase 0 review only

Paste this after adding the Phase 0 documents to the new repository:

```text
Read the root CLAUDE.md and every document in /docs before doing anything.

We are currently in Phase 0. Do NOT generate application code, install packages, create a database, or begin Phase 1 yet.

Your task is to review the PRD, architecture, database plan, and roadmap as one coherent specification.

Return:
1. A concise summary of the product and its non-negotiable requirements.
2. Any contradictions between documents.
3. Missing or risky decisions that must be resolved before Phase 1, 2, 3, 6, or 7.
4. A proposed repository setup checklist (no commands executed).
5. A list of acceptance criteria you will use to know Phase 1 is complete.
6. Any technical recommendation you disagree with, with a reason and a lower-complexity alternative.

Do not silently change the specification. Do not ask broad preference questions. Ask only a focused question if a decision blocks the design. Otherwise document a conservative assumption.

Finish with: “Phase 0 review complete — waiting for approval to begin Phase 1.”
```

## 2. Approval gate

After reviewing Claude's Phase 0 review, the user approves or edits the documents. Only then can Phase 1 begin. The user should commit the approved Phase 0 documents before implementation starts.

## 3. Standard prompt for each bounded task

```text
Read CLAUDE.md and the relevant docs before editing.

Current phase: [PHASE NUMBER AND NAME]
Approved task: [ONE SPECIFIC TASK]
Out of scope: [FEATURES THAT MUST NOT BE BUILT YET]

First inspect the existing project and report:
- current state,
- files likely to change,
- implementation plan,
- risks/assumptions,
- tests to run.

Wait for my approval before making changes if the task is substantial.

After approval, implement only this task. Keep the change small and explain important concepts in beginner-friendly language. Do not rewrite unrelated files or add packages without explaining why.

Then run the relevant checks and report the exact commands and real results. Give me a short manual test checklist. Update the docs and roadmap status. Do not start the next task automatically.
```

## 4. Phase-specific implementation gates

### Phase 1 — design system and responsive shell

First set up `frontend/` and present 2–3 original visual directions. After the user picks one, lock colour and type tokens for light and dark, then build layout primitives, navigation (Today, Goals, Calendar, Progress, More), and page shells. No fake working buttons; unbuilt screens are labelled as not yet available. User approves Phase 1 before Phase 2.

### Phase 2 — local planner foundation

Work in this order:

1. Time engine and schedule rules, with tests.
2. Local Dexie schema and repository layer.
3. Categories, goals, logs, progress entries, pauses, rest days, and the Today screen.
4. Export, restore, persistent storage, the offline shell, and basic PWA installability (manifest, icons, standalone display, Android installation).

Steps 1–4 form the January 2 checkpoint. Then:

5. Special-day override rules, tested without screens.
6. Tasks and daily notes.

Phase 2 is complete only after all six. Keep the API and account features out of scope.

### Phase 3 — streaks and achievements

Build on the Phase 2 time engine. Implement the written rules with pure, testable calculation functions before adding animations. Test scheduled days, non-scheduled days, weekly goals, incomplete targets, historical edits, timezone boundaries, and duplicate badge unlocks. Animation comes after correctness.

### Phase 4 — calendar and special days

Build calendar and special-day screens on the Phase 2 override rules, including conflict resolution. Test that normal schedules are not mutated and that override expiry restores the normal schedule.

### Phase 5 — analytics

Write metric definitions and tests first. Confirm that skipped, paused, unscheduled, incomplete, and completed records are distinct. Add charts after the data is correct.

### Phase 6 — backend and accounts

Set up Express, PostgreSQL, Prisma 7 migrations, authentication, ownership authorization, validation, and API tests. Use a separate development/test database. Do not expose secrets or use local browser storage as an authentication vault.

### Phase 7 — synchronization

Build the sync protocol as a bounded set of tasks: device registration, mutation idempotency, push, pull, version conflicts, tombstones, local data merge, then two-device end-to-end tests. Never delete the outbox entry until server acknowledgement is confirmed.

### Phase 8 — reminders and animation polish

Add only platform-supported notifications and clearly communicate permission/limitations. Test reduced-motion behavior. Use the smallest number of animation libraries that achieves the design.

### Phase 9 — release readiness

Run regression, accessibility, offline, sync, security, performance, backup, and restoration tests. Do not declare release-ready if critical data-loss or authorization tests fail.

## 5. How the user should review Claude's output

For every task, ask Claude to provide:

- A short explanation of the concept.
- Files created/changed and what each does.
- Commands actually executed and their results.
- Manual test steps the user can perform.
- Known limitations and what remains unfinished.
- A suggested commit message (do not auto-commit unless asked).

The user should review the changed files and test the feature before approving the next task.

## 6. Git checkpoints

Recommended branch pattern:

```text
main
phase-1/design-system
phase-2/local-goals
phase-3/streak-achievements
phase-4/calendar-special-days
phase-5/analytics
phase-6/backend-auth
phase-7/device-sync
phase-8/pwa-polish
phase-9/release-hardening
```

A branch can contain several small commits. Merge only after the phase acceptance checklist passes. Never force-push or delete a branch without explicit user approval.

## 7. Definition of done for a task

A task is complete only when:

- The approved scope is implemented.
- No unrelated behavior has been broken.
- Relevant type-check/lint/test/build/API checks pass, or failures are clearly reported.
- Manual verification steps are provided.
- Accessibility and mobile behavior have been considered.
- Documentation is updated.
- No secrets or personal data are committed.
- The user understands what changed and approves the checkpoint.
