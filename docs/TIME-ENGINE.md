# Time engine (Phase 2, step 1)

Code: `frontend/src/lib/time/`. Pure functions that follow PRD FR-08. They never read the clock; the current date is passed in.

- `plannerDate`: which day an instant belongs to.
- `periodOf`: the week or month around a date.
- `dayState`: the state of a goal on one day.
- `periodState`: progress of a weekly or monthly goal.
- `editStartsOn`: when a schedule edit takes effect.

## Not handled yet

- Changes of timezone or day start over time: one set of settings is applied to all dates. This needs the time settings history, due with local storage.
- Special-day overrides (Phase 2, step 5).
- Streak counting (Phase 3).
