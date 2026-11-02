---
name: add-song
description: Add a song to the vocal-cue library. Use when the user asks to add, import, or seed a new song (by name, by lrclib id, or from a pasted/downloaded .lrc file), or to fix the timings of a song already in the library.
---

# Adding a song

A song is a title, an artist and a list of `cues` — `{ start, text }` pairs where `start` is
seconds from the beginning of the **original** recording (reference time). The app calibrates
those times to whatever backing track is actually playing, so never hand-tune `start` values to
a particular minus-one: that is what the SYNC button is for.

Never type lyrics from memory. Every song comes from an `.lrc` file with real timestamps.

## Route 1 — into the seed library (`src/songs.ts`), the default when asked to "add to the base"

```bash
node scripts/add-song.mjs --list "artist song title"   # see candidates on lrclib.net
node scripts/add-song.mjs --id 35202542                # import the chosen one
node scripts/add-song.mjs --id 35202542 --slug my-id   # explicit id, if the auto slug is bad
npx prettier --write src/songs.ts
```

The script fetches synced lyrics from lrclib.net, writes `<slug>.lrc` at the project root (the
source of truth, next to `siluet.lrc`), parses it with the app's own `parseLrc`, and inserts the
song into `src/songs.ts`. It refuses to overwrite an existing id.

Picking between candidates: prefer the one whose duration matches the recording the user sings
to and which has the most timed lines. Compare them by line count and last timestamp, not by
reading the lyrics.

If lrclib has nothing, ask the user for an `.lrc` file or a link; do not invent timings.

## Route 2 — into the user's own library (localStorage)

There is no code change and no script here. Tell the user to open the editor screen in the app
and paste the LRC text. This is the normal path for one-off songs and for songs a script cannot
reach. Seed songs can be corrected this way too — a user song with the same id wins over the
seeded one (`mergeLibrary`).

## After the import

```bash
npm run build && npm test
```

Then look at the library screen at iPhone width (320–390 px) — a long Russian title is the thing
that breaks the row. `src/songs.ts` is excluded from coverage thresholds, so no new tests are
needed for a data-only change.

## Gotchas

- `sourceUrl` is metadata only. The app never fetches or embeds it, and it plays no audio.
- Song ids are latin, kebab-case, and must be unique across seed + user songs.
- Duplicate timestamps are dropped and untagged lines are skipped by `parseLrc`; a big skip count
  means the file is plain lyrics, not LRC.
- lrclib rate-limits by IP: a burst of searches gets `503`/`429 Too many requests`. The script waits and retries
  (6 tries); if it still fails, it is the limit, not a dead site — wait a minute (2026-11-02: four songs in a row,
  most calls failed before the retry was added).
- A phrase the owner quotes may be a chorus line, not the title («Твоя любовь — это так красиво» is Лазарев
  «Так красиво»): search a shorter part of it and confirm the line in the candidate's `syncedLyrics`.
- Deploy: commit and push to `main` of `IlyaGorchakov5/songs` (this folder is that repo since 2026-11-02). GitHub
  Actions (`.github/workflows/deploy.yml`) runs tests, builds and publishes to GitHub Pages
  (https://ilyagorchakov5.github.io/songs/) in ~1–2 min; the same from the Mac and from a cloud session. A cloud
  session needs lrclib.net allowed in its network settings. Pushing is a production deploy: auto mode may ask the owner.
- `[offset:]` in an LRC is in milliseconds and positive means *earlier*; `parseLrc` already
  applies it, do not apply it twice.
