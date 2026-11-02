# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev              # Vite dev server
npm run dev -- --host    # expose on LAN to test on a real iPhone
npm run build            # tsc -b && vite build
npm test                 # vitest run
npm run test:watch
npm run coverage         # enforces thresholds: 80% lines/statements/functions, 75% branches
npm run lint             # eslint .
npm run format           # prettier --write .
```

Single test file / single test:

```bash
npx vitest run src/timing.test.ts
npx vitest run -t 'solveTwoPoint'
```

Coverage thresholds are configured in `vite.config.ts` and `src/main.tsx`, `src/songs.ts`,
`src/types.ts` are excluded from them. Adding an uncovered module will fail `npm run coverage`.

## What this app is

A personal vocal teleprompter PWA (iPhone portrait first, Russian UI). It shows one lyric line
very large and advances it on a timer. **It never plays audio.** The backing track plays
elsewhere (x-minus.pro, a teacher's laptop); the app is an independent clock the singer aligns
to that track. `sourceUrl` on a song is metadata only — never fetch or embed it.

## Time model — the core of the app

Cue timestamps in a song are **reference time** (from the original recording). What plays is a
different rendition, so every displayed time goes through a calibration:

```
playbackTime = referenceTime / speed + offset
```

`src/timing.ts` owns this and is pure. `speed` is clamped to 0.95–1.05 (`MIN_SPEED`/`MAX_SPEED`) —
anything wider is a mis-tap, not a tempo. Two SYNC taps closer than `MIN_ANCHOR_GAP` (10 s of
reference time) are rejected, because human tap error dominates the tempo estimate there.

Two calibration paths, both driven by the one SYNC button in `PerformScreen`:

- **One tap** (`syncCueHere`) — moves `offset` only, keeps `speed`. Safe mid-song.
- **Two-point mode** (`solveTwoPoint`) — solves `speed` and `offset` from two `Anchor`s. The
  first tap also applies an offset-only sync so the singer is never adrift while waiting for
  the second tap.

`Anchor` stores the raw `(reference, playback)` pair, not a derived calibration, so anchors stay
valid after offset/speed change.

## Architecture

`App.tsx` is a screen switch (`library` / `perform` / `pages` / `editor`) with no router.

**Page view** (`PagesScreen`, `pages.ts`) shows a page of 2–4 lines, turned by hand with two
big buttons or a swipe; no clock. `paginate` picks the cuts per song: at stanza breaks
(`Cue.breakBefore`, set by `parseLrc` from a blank line or an empty stamp) and at pauses longer
than the line's length would explain. Every song has both views, switched from the top-right
button. A song with `untimed: true` (plain lyrics, `start` is just the line number) has no
clock to follow, so its one-line view is `PagesScreen` with `singleLine` — lines turned by
hand, no Play or SYNC — instead of `PerformScreen`. Used when lrclib has no synced version
(e.g. `ne-pokiday-menya`).

**Library = seed + user songs.** `src/songs.ts` ships with the code; user songs live in
`localStorage`. `mergeLibrary` gives user songs priority over a seed song with the same id, so a
seeded song can be corrected in the UI without touching code. `App` holds `userSongs` in state
and persists on every change via an effect — that state is the single writer of
`vocal-cue:songs`.

**Calibration is per song × per profile.** A song has several `CalibrationProfile`s ("Original",
"x-minus 744302", teacher's version), stored under `vocal-cue:profiles:<songId>`. A profile *is*
a `Calibration` structurally, so every function in `timing.ts` accepts a profile directly.
`useProfiles` writes to storage on every change — calibration is never explicitly saved by the
user. `storage.ts` still reads the pre-profiles key `vocal-cue:calibration:<songId>` as a
fallback; don't delete that path.

**Everything read out of `localStorage` is validated** by type guards in `storage.ts` before use,
and reads/writes are wrapped in try/catch (Safari private mode throws on access rather than
returning null). Keep that shape when adding stored data.

**`useTimer` keeps elapsed time in three places on purpose**: `elapsed` state (render only),
`baseElapsedRef` (value at last pause/seek), `startedAtRef` (`performance.now()` at resume, null
while paused). Any new seek path must update all three or the clock drifts. Rendering is driven
by a `requestAnimationFrame` loop, not intervals.

**Gestures are hand-rolled in `useGestures.ts`** over pointer events, with deliberate guards: a
single tap on the lyric stage does nothing (an elbow must not stop the song), and `useSafePress`
rejects long presses, sliding fingers, and double-fires on the SYNC button. Don't replace these
with plain `onClick`.

**LRC import** (`lrc.ts`) is the normal way songs get in — the editor parses pasted LRC. It
supports `[mm:ss(.xx|.xxx)]`, multiple tags per line, `[ti:]/[ar:]/[al:]`, and `[offset:]` in ms
(positive offset means lyrics appear *earlier*). Untagged lines are skipped and counted for the
UI.

## Conventions

- No CSS framework: one hand-written `src/styles.css`, mobile-first. Icons from `lucide-react`.
- UI strings are Russian; code, comments and identifiers are English.
- Prettier: no semicolons, single quotes, width 90, no trailing commas. `no-console` is on
  (`warn`/`error` allowed) — storage failures use `console.warn`.
- Tests sit next to sources (`src/timing.test.ts`), Vitest globals are on, jsdom, and
  `src/test/setup.ts` clears `localStorage` before each test.
- Named constants over magic numbers is followed throughout (`JUMP_SECONDS`, `UNDO_WINDOW_MS`,
  `SWIPE_MIN_DISTANCE`, …) — match that when adding thresholds.
- After UI changes, verify visually at iPhone width (320–390 px) before calling it done;
  `dogfood-output/` holds screenshots and a report from an earlier pass.

## Product constraints to respect

1. iPhone portrait first, one-handed reach.
2. The singing screen stays minimal — no waveforms, no complex graphs.
3. Every calibration change saves automatically; there is no Save button for calibration.
4. A destructive one-tap action needs an undo affordance (SYNC leaves a 5 s "Вернуть как было").
