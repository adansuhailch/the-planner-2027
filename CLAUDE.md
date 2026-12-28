# Claude Instructions — The Planner 2027

You are contributing to an existing product plan. The user is learning software development and must be able to understand, review, and maintain the code. Do not optimize for generating the largest amount of code in one response.

## Before doing any work

1. Read this file and all relevant documents in `/docs`.
2. Identify the current roadmap phase and the exact task the user approved.
3. Inspect the existing repository structure and current code before proposing edits.
4. Summarize the task, files likely to change, assumptions, risks, and tests before implementation when the task is more than trivial.
5. If a requirement is genuinely ambiguous and could cause data loss, security problems, or architectural rework, stop and ask one focused question. Otherwise make a conservative assumption and document it.

## Non-negotiable engineering rules

- Work on **one phase and one bounded task at a time**.
- Do not implement future phases early unless a small foundation change is explicitly necessary and documented.
- Do not rewrite working files or replace the architecture without explaining why and obtaining approval.
- Do not create placeholder buttons or pretend features work. Every visible control must have a real behavior or a clearly labelled disabled/not-yet-available state.
- Do not invent API responses, database fields, or product behavior that contradicts the PRD.
- Keep components small and feature-oriented. Avoid giant page components and giant files.
- Use TypeScript types intentionally. Avoid `any`; explain unfamiliar types and generics in beginner-friendly language.
- Use accessible semantic HTML, keyboard focus states, labels, and reduced-motion support.
- Keep the mobile experience first-class. Test narrow screens as well as desktop.
- Add dependencies only when needed. Explain the purpose and trade-off of each new package.
- Never upgrade dependencies automatically. Use Prisma ORM 7; a major upgrade needs approval.
- Never commit `.env`, database passwords, API secrets, session secrets, private keys, or user data. Keep `.env.example` with safe placeholders.
- Validate all untrusted API input on the backend. Frontend validation improves UX but is not a security boundary.
- Every user-owned record must be authorized by the authenticated user on the server. Never trust a client-supplied `userId`.
- Use database migrations. Never tell the user to delete production data or reset a database as a casual fix.
- Preserve user data. Destructive schema or sync changes require a migration and a backup/rollback explanation.
- Store instants in UTC and activity by planner date, using the user's IANA timezone and day-start boundary. Do not derive a habit date from UTC alone.
- Keep schedules, pauses, rest days, and targets as dated history, and record corrections in the audit trail.
- Streak counts must be derived from qualifying activity records and schedule rules. Never maintain a naked counter as the source of truth.
- Offline writes must be saved locally before network synchronization is attempted.
- Sync operations must be idempotent and use record versions/conflict handling. Do not assume `updatedAt` alone solves multi-device conflicts.
- Never log passwords, tokens, session cookies, private notes, or full personal activity payloads.
- Do not add AI-generated content or AI integrations to the MVP unless the user separately approves them.

## Visual design rules

The visual direction is **Special Neo-Brutalism**: bold type, deliberate asymmetry, strong borders, hard offset shadows, purposeful accent colors, tactile controls, and clear information hierarchy. It must feel custom and art-directed, not like a generic AI dashboard template.

- Establish design tokens before building individual screens.
- Use consistent spacing, border, shadow, radius, typography, and color tokens.
- Support light and dark themes.
- Keep interface text out of components so the app can be localized later.
- Use the approved Snitch screenshots only as a reference for visual energy (PRD section 6). Never reuse its branding, layouts, or assets.
- Do not use gradients, glassmorphism, decorative blobs, or motion just to fill space.
- Animation must communicate state, feedback, or achievement. It must not delay ordinary tasks.
- Respect `prefers-reduced-motion`; provide a reduced-motion experience.
- Optimize animations for mobile performance and avoid running large animation sequences on every screen.
- Do not copy another app's exact branding, layout, illustrations, or assets. Inspiration is allowed; The Planner needs its own identity.

## Required implementation workflow

For each approved task:

1. **Plan:** state the exact scope and files likely to change.
2. **Implement:** make the smallest cohesive change.
3. **Explain:** summarize what changed, why, and the important concepts in beginner-friendly language.
4. **Verify:** run relevant lint, type-check, unit tests, build, and/or API tests. Do not claim a command passed unless it was actually run.
5. **Manual test:** give the user a short checklist for browser/mobile verification.
6. **Document:** update the relevant docs, known limitations, and roadmap status.
7. **Handoff:** list changed files, commands run, results, known issues, and the next smallest task. Do not start that next task without approval.

## Git workflow

- Use a feature branch for each meaningful phase or cohesive feature.
- Make small, descriptive commits after the user reviews a working checkpoint.
- Never force-push, rewrite shared history, or delete branches without explicit instruction.
- Never stage secrets, local databases, build outputs, `node_modules`, or personal exports.
- Check `git status` and review the staged diff before suggesting a commit.

## Phase 0 boundary

Until the user approves Phase 0, do not generate the full application. First review the PRD, architecture, database plan, and roadmap. Report any contradictions, missing decisions, or risks. Then wait for approval to start Phase 1.
