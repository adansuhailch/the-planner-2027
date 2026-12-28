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

The user has confirmed **React, Express, PostgreSQL, and a new repository**. The remaining choices below are engineering recommendations in this Phase 0 proposal and can be revised before implementation.

| Layer | Proposed choice |
|---|---|
| Frontend | React + TypeScript + Vite |
| Backend | Node.js + Express 5 + TypeScript |
| Database | PostgreSQL |
| ORM and migrations | Prisma ORM (use current stable version and its matching official docs) |
| Offline storage | IndexedDB through Dexie |
| API | Versioned REST API (`/api/v1`) |
| PWA | Vite PWA tooling / service worker, introduced with the offline foundation and polished later |
| Styling | Custom CSS variables + CSS Modules |
| Icons | Lucide React |
| Charts | Recharts (analytics phase) |
| Animation | Motion for common UI transitions; add GSAP or Rive only for a specific justified sequence |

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

## Current status

- [x] Product and technical foundation selected
- [x] Phase 0 PRD drafted
- [x] System architecture drafted
- [x] Database plan drafted
- [x] Claude implementation workflow drafted
- [ ] User reviews and approves Phase 0
- [ ] Create the GitHub repository
- [ ] Start Phase 1: design system and responsive UI shell

## Documents

- [`docs/PHASE-0-PRD.md`](docs/PHASE-0-PRD.md)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/DATABASE-PLAN.md`](docs/DATABASE-PLAN.md)
- [`docs/CLAUDE-WORKFLOW.md`](docs/CLAUDE-WORKFLOW.md)
- [`docs/PHASE-ROADMAP.md`](docs/PHASE-ROADMAP.md)
- [`docs/TECHNICAL-REFERENCES.md`](docs/TECHNICAL-REFERENCES.md)

## Important scope note

The Planner 2027 is a product name and first-year edition, not a hard-coded end date. The data model must support future calendar years without requiring a new application or deleting historical records.
