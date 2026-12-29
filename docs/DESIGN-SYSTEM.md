# Design system

Direction: **A, Stamp card** (chosen on 2026-12-29 by Claude at the user's request).

- Tokens live in `frontend/src/styles/tokens.css`. Components use tokens, not raw values.
- Display type: Baloo 2 800. Body type: Atkinson Hyperlegible 400/700. Both are bundled, so they need no network.
- Themes follow the device setting. A manual switch is not built yet.
- Shapes: 3px outline, 5px hard shadow, dashed "perforated" edge on cards.
- Progress objects (round stamps) arrive in Phase 2, always with a text count.

## Contrast (calculated from the token values)

| Pair | Light | Dark |
|---|---|---|
| Text on background | 14.9:1 | 15.4:1 |
| Text on card | 17.5:1 | 12.5:1 |
| Header text on blue | 7.6:1 | 7.6:1 |
| Current tab text on orange | 6.7:1 | 6.7:1 |

## New packages

- `react-router`: one address per screen, so Back and reload work. Trade-off: extra bundle size.
- `lucide-react`: the approved icon set.
- `@fontsource/*`: font files served by the app itself. Trade-off: more build files.

## Known limitations

Not yet checked in a real browser or on a phone. Every screen is a placeholder.
A deployed host must serve `index.html` for all paths, or reloading `/goals` will fail.

## Tidy-up (supersedes the boxed cards)

Sections are open areas divided by a dashed line. Boxes remain for the page header, buttons, fields and dialogs. Long forms are folded. Date and time use the app's own `DatePicker` and `TimePicker` (`frontend/src/components/`).
