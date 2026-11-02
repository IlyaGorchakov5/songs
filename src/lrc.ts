import type { Cue } from './types'

export type LrcParseResult = {
  cues: Cue[]
  title?: string
  artist?: string
  album?: string
  errors: string[]
}

// [mm:ss], [mm:ss.xx], [mm:ss.xxx] — minutes may exceed 59 on long tracks.
const TIME_TAG = /\[(\d{1,3}):([0-5]?\d)(?:[.:](\d{1,3}))?\]/g
const META_TAG = /^\[(ti|ar|al|offset):([^\]]*)\]$/i

const MAX_REPORTED_ERRORS = 5

function tagToSeconds(minutes: string, seconds: string, fraction?: string) {
  const fractional = fraction ? Number(`0.${fraction}`) : 0
  return Number(minutes) * 60 + Number(seconds) + fractional
}

function stripTimeTags(line: string) {
  return line.replace(TIME_TAG, '').trim()
}

// LRC spec: a positive [offset:] means the lyrics should appear earlier.
function applyOffset(start: number, offsetMs: number) {
  return Math.max(0, start - offsetMs / 1000)
}

function byStart(a: Cue, b: Cue) {
  return a.start - b.start
}

function dropDuplicateStarts(cues: Cue[]) {
  return cues.filter((cue, index) => index === 0 || cue.start !== cues[index - 1].start)
}

export function parseLrc(text: string): LrcParseResult {
  if (typeof text !== 'string' || !text.trim()) {
    return { cues: [], errors: ['Пусто — вставьте текст в формате LRC.'] }
  }

  const meta: Record<string, string> = {}
  const raw: Cue[] = []
  const errors: string[] = []
  let offsetMs = 0
  let skipped = 0
  // Set by a blank line (or an empty stamp) once some lyrics are in.
  let pendingBreak = false

  text.split(/\r?\n/).forEach((line, index) => {
    const trimmed = line.trim()
    if (!trimmed) {
      pendingBreak = raw.length > 0
      return
    }

    const metaMatch = META_TAG.exec(trimmed)
    if (metaMatch) {
      const [, name, value] = metaMatch
      const key = name.toLowerCase()
      if (key === 'offset') {
        const parsed = Number(value.trim())
        if (Number.isFinite(parsed)) offsetMs = parsed
        else errors.push(`Строка ${index + 1}: непонятный [offset:${value}]`)
      } else {
        meta[key] = value.trim()
      }
      return
    }

    TIME_TAG.lastIndex = 0
    const stamps = [...trimmed.matchAll(TIME_TAG)]
    if (!stamps.length) {
      skipped += 1
      if (errors.length < MAX_REPORTED_ERRORS) {
        errors.push(`Строка ${index + 1}: нет метки времени, пропущена`)
      }
      return
    }

    const cueText = stripTimeTags(trimmed)
    // A stamp with no text marks an instrumental gap, not an error.
    if (!cueText) {
      pendingBreak = raw.length > 0
      return
    }

    const breakBefore = pendingBreak
    pendingBreak = false
    stamps.forEach(([, minutes, seconds, fraction]) => {
      raw.push({
        start: applyOffset(tagToSeconds(minutes, seconds, fraction), offsetMs),
        text: cueText,
        ...(breakBefore ? { breakBefore } : {})
      })
    })
  })

  if (skipped > MAX_REPORTED_ERRORS) {
    errors.push(`…и ещё ${skipped - MAX_REPORTED_ERRORS} строк без метки времени`)
  }
  if (!raw.length) {
    errors.push('Не нашлось ни одной строки вида [00:18.40]Текст.')
  }

  return {
    cues: dropDuplicateStarts([...raw].sort(byStart)),
    title: meta.ti,
    artist: meta.ar,
    album: meta.al,
    errors
  }
}

function pad(value: number, size: number) {
  return String(value).padStart(size, '0')
}

// Round-trip for the editor: existing cues are shown back as LRC text.
export function formatLrc(cues: Cue[]): string {
  return cues
    .map((cue) => {
      const minutes = Math.floor(cue.start / 60)
      const seconds = Math.floor(cue.start % 60)
      const hundredths = Math.round((cue.start % 1) * 100)
      const line = `[${pad(minutes, 2)}:${pad(seconds, 2)}.${pad(hundredths, 2)}]${cue.text}`
      return cue.breakBefore ? `\n${line}` : line
    })
    .join('\n')
}
