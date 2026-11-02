#!/usr/bin/env node
// Adds a song to the seed library (src/songs.ts) using synced lyrics from lrclib.net.
// The .lrc file is kept next to the project root, like siluet.lrc, as the source of truth.
//
//   node scripts/add-song.mjs "Магомаев Луч солнца золотого"
//   node scripts/add-song.mjs --list "Магомаев"
//   node scripts/add-song.mjs --id 35202542
//   node scripts/add-song.mjs --id 35202542 --slug luch-solnca
//
// After it runs: npx prettier --write src/songs.ts && npm run build

import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseLrc } from '../src/lrc.ts'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SONGS_FILE = path.join(ROOT, 'src', 'songs.ts')
const API = 'https://lrclib.net/api'
const USER_AGENT = 'vocal-cue-pwa (personal teleprompter)'
const FETCH_TIMEOUT_MS = 20000

const TRANSLIT = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'c',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya'
}

function slugify(text) {
  return [...text.toLowerCase()]
    .map((char) => (char in TRANSLIT ? TRANSLIT[char] : char))
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

async function apiGet(pathname, params) {
  const url = new URL(`${API}${pathname}`)
  Object.entries(params ?? {}).forEach(([key, value]) => url.searchParams.set(key, value))

  // lrclib rate-limits by IP and answers 503/429 to a burst of requests: wait and retry
  let response
  for (let attempt = 1; attempt <= 6; attempt++) {
    response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
    })
    if (response.status !== 503 && response.status !== 429) break
    await new Promise((resolve) => setTimeout(resolve, attempt * 2000))
  }
  if (!response.ok) {
    throw new Error(`lrclib ${response.status} ${response.statusText} on ${url.pathname}`)
  }
  return response.json()
}

function describe(track) {
  const minutes = Math.floor((track.duration ?? 0) / 60)
  const seconds = String(Math.round((track.duration ?? 0) % 60)).padStart(2, '0')
  const synced = track.syncedLyrics ? 'с таймкодами' : 'БЕЗ таймкодов'
  return `${track.id}  ${track.artistName} — ${track.trackName}  (${minutes}:${seconds}, ${synced})`
}

async function findTrack(query) {
  const results = await apiGet('/search', { q: query })
  const synced = results.filter((track) => track.syncedLyrics)
  if (!synced.length) {
    throw new Error(`Нет версий с таймкодами по запросу «${query}». Попробуйте --list.`)
  }
  return synced[0]
}

function toSongEntry(track, cues, slug) {
  const lines = cues
    .map((cue) => {
      const mark = cue.breakBefore ? ', breakBefore: true' : ''
      return `    { start: ${cue.start}, text: ${JSON.stringify(cue.text)}${mark} }`
    })
    .join(',\n')

  return [
    '  {',
    `    id: ${JSON.stringify(slug)},`,
    `    title: ${JSON.stringify(track.trackName)},`,
    `    artist: ${JSON.stringify(track.artistName)},`,
    `    duration: ${Math.round(track.duration)},`,
    '    cues: [',
    lines.replace(/^ {4}/gm, '      '),
    '    ]',
    '  }'
  ].join('\n')
}

function insertSong(source, entry) {
  const closing = source.lastIndexOf('\n]')
  if (closing === -1) throw new Error('Не нашёл конец массива songs в src/songs.ts')
  return `${source.slice(0, closing)},\n${entry}${source.slice(closing)}`
}

async function main() {
  const args = process.argv.slice(2)
  const flag = (name) => {
    const index = args.indexOf(name)
    return index === -1 ? undefined : args[index + 1]
  }
  const query = args
    .filter((arg) => !arg.startsWith('--') && !isFlagValue(args, arg))
    .join(' ')

  if (args.includes('--list')) {
    const results = await apiGet('/search', { q: flag('--list') ?? query })
    if (!results.length) {
      console.log('Ничего не найдено.')
      return
    }
    results.forEach((track) => console.log(describe(track)))
    return
  }

  const id = flag('--id')
  const track = id
    ? await apiGet(`/get/${encodeURIComponent(id)}`)
    : await findTrack(query)
  if (!track?.syncedLyrics) {
    throw new Error(`У трека ${id ?? query} нет синхронизированного текста.`)
  }
  console.log(`Беру: ${describe(track)}`)

  const parsed = parseLrc(track.syncedLyrics)
  if (!parsed.cues.length) {
    throw new Error(`LRC не распарсился: ${parsed.errors.join('; ')}`)
  }
  if (parsed.errors.length) parsed.errors.forEach((error) => console.log(`  ${error}`))

  const slug = flag('--slug') ?? slugify(track.trackName)
  const source = await readFile(SONGS_FILE, 'utf8')
  if (source.includes(`id: '${slug}'`)) {
    throw new Error(
      `Песня с id '${slug}' уже есть в src/songs.ts. Задайте --slug другой.`
    )
  }

  const lrcPath = path.join(ROOT, `${slug}.lrc`)
  await writeFile(lrcPath, `${track.syncedLyrics.trim()}\n`, 'utf8')
  await writeFile(
    SONGS_FILE,
    insertSong(source, toSongEntry(track, parsed.cues, slug)),
    'utf8'
  )

  console.log(`Готово: ${parsed.cues.length} строк, id '${slug}'.`)
  console.log(`  ${path.relative(ROOT, lrcPath)}`)
  console.log(`  ${path.relative(ROOT, SONGS_FILE)}`)
  console.log('Дальше: npx prettier --write src/songs.ts && npm run build')
}

function isFlagValue(args, arg) {
  const index = args.indexOf(arg)
  return index > 0 && args[index - 1].startsWith('--')
}

main().catch((error) => {
  console.error(`Не получилось: ${error.message}`)
  process.exit(1)
})
