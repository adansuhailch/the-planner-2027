# The Planner 2027

**Build consistency. Own your progress.**

The Planner is a mobile-first, offline-first personal planner for goals, habits, schedules, special days, streaks, achievements, notes, and progress analytics. It is installable as a Progressive Web App (PWA), works on desktop and mobile browsers, and can synchronize a user's data across devices through a custom API and PostgreSQL database.

## Product principles

1. **User control:** the user defines goals, schedules, targets, and what counts as success.
2. **Offline-first:** the core planner must remain usable without a network connection.
3. **Sync-safe:** local changes are queued and synchronized when connectivity returns; conflicts are handled explicitly.
4. **History is trustworthy:** streaks, achievements, and analytics are derived from recorded activity, not editable counters.
5. **Mobile-first:** mobile interaction is designed first, then adapted for larger screens.
6. **Distinct visual identity:** custom Special Neo-Brutalism, not a generic dashboard template.
7. **Understandable engineering:** small changes, clear explanations, tests, and documentation after every phase.
8. **Privacy by default:** account data belongs to the user; no unnecessary tracking or AI features in the MVP.

## Technical foundation

The user has approved the technology stack below. Changing it needs approval.

| Layer | Proposed choice |
|---|---|
| Frontend | React + TypeScript + Vite |
| Backend | Node.js + Express 5 + TypeScript |
| Database | PostgreSQL |
| ORM and migrations | Prisma ORM 7 (pinned; no automatic upgrades) |
| Offline storage | IndexedDB through Dexie |
| API | Versioned REST API (`/api/v1`) |
| PWA | Vite PWA tooling / service worker, basic installability and offline launch in Phase 2, polished in Phase 8 |
| Styling | Custom CSS variables + CSS Modules |
| Icons | Lucide React |
| Charts | Recharts (analytics phase) |
| Animation | Motion; GSAP and Rive deferred until there is a demonstrated need |
| Tooling and tests | npm, ESLint, Prettier, Vitest; Playwright once full flows exist |
| Initial frontend hosting | Vercel (proposed) |

Use an Active LTS Node.js release at implementation time. On 2026-12-29, Node.js 26 is listed as Active LTS. Check the official release schedule before setup: https://github.com/nodejs/Release

## Repository layout

```text
the-planner-2027/
├── frontend/                 # React + TypeScript + Vite PWA
│   ├── public/
│   └── src/
│       ├── app/              # App shell, routes, providers
│       ├── components/       # Reusable UI components
│       ├── features/         # Feature-first modules
│       ├── styles/           # Design tokens and global styles
│       ├── lib/              # Shared frontend utilities
│       └── offline/          # IndexedDB, outbox, sync client
├── backend/                  # Express API
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── modules/          # Auth, goals, logs, tasks, sync, etc.
│       ├── services/
│       ├── db/
│       └── app.ts
├── docs/                     # Product and engineering documentation
├── .gitignore
├── CLAUDE.md
└── README.md
```

Keep frontend and backend as separate packages initially. Do not add a complex workspace or a shared package until there is a demonstrated need.

## Run the frontend

Needs Node.js 22.12 or newer (an Active LTS release is recommended).

```bash
cd frontend
npm ci          # install the exact locked versions
npm run dev     # start the development server
```

Checks: `npm run lint`, `npm run format:check`, `npm test`, `npm run build`.

## Current status

Updated 2026-12-29. The offline planner is in use, installed on an Android phone. The backend and sync are not started.

**Working:** goals (four tracking modes, schedules, categories), Today, tasks, daily notes, rest and special days, pauses, streaks, badges and celebrations, month calendar, analytics, backup and restore, offline launch, update prompt and app guide.

**Not built:** day and week calendar views, editing from the calendar, choosing which goals count for the streak, editing checklist items or special days, restoring an archived goal, time settings and timezone history, best weekday, single-goal reports, task completion rate.

**Not yet checked:** contrast of every colour pair, screen readers, large text, tablet and desktop layouts, keyboard use of every screen, reduced motion on a real device.

Where each phase stands is shown by the ticked items in [`docs/PHASE-ROADMAP.md`](docs/PHASE-ROADMAP.md).

## Documents

- [`docs/LOCAL-STORAGE.md`](docs/LOCAL-STORAGE.md): what was built, feature by feature
- [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md)
- [`docs/PHASE-0-PRD.md`](docs/PHASE-0-PRD.md)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/DATABASE-PLAN.md`](docs/DATABASE-PLAN.md)
- [`docs/CLAUDE-WORKFLOW.md`](docs/CLAUDE-WORKFLOW.md)
- [`docs/PHASE-ROADMAP.md`](docs/PHASE-ROADMAP.md)
- [`docs/TECHNICAL-REFERENCES.md`](docs/TECHNICAL-REFERENCES.md)

## Important scope note

The target for a first usable offline planner is January 2, 2027. That build is a Phase 2 checkpoint, not version 1.0; see PRD section 4.1.1.

The Planner 2027 is a product name and first-year edition, not a hard-coded end date. The data model must support future calendar years without requiring a new application or deleting historical records.
