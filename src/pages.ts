import type { Cue } from './types'

// A page holds 2–4 lines. Where to cut is chosen per song: at stanza breaks
// (blank lines in the source) and at the longest pauses between sung lines.
export const MAX_LINES_PER_PAGE = 4

// Preferred page sizes: full pages are best, a lone line is a last resort.
const SIZE_COST = [Infinity, 3, 0.6, 0.1, 0]
// Cost of cutting where nothing suggests a break (scaled by 1 − strength).
const CUT_COST = 1
// Cost of running a page across a break (scaled by its strength).
const CROSS_COST = 2
// A gap this many times the expected one counts as a full break.
const PAUSE_FOR_FULL_BREAK = 3
// A pause-only break never beats a real blank line in the text.
const MAX_PAUSE_STRENGTH = 0.9
// Blank lines after more than this share of lines are formatting, not stanzas.
const MAX_BREAK_SHARE = 0.5

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)] ?? 0
}

// Time from one line to the next includes singing the line itself, so the
// gap is compared with what a line of that length usually takes.
function expectedGaps(cues: Cue[], gaps: number[]) {
  const letters = (cue: Cue) => Math.max(1, cue.text.length)
  const secondsPerLetter = median(gaps.map((gap, index) => gap / letters(cues[index])))
  return gaps.map((_, index) => secondsPerLetter * letters(cues[index]))
}

// strengths[k] (0..1) says how natural it is to start a page at cue k.
export function breakStrengths(cues: Cue[]): number[] {
  const gaps = cues.slice(1).map((cue, index) => cue.start - cues[index].start)
  const expected = expectedGaps(cues, gaps)
  const flagged = cues.filter((cue) => cue.breakBefore).length
  const trustFlags = flagged <= (cues.length - 1) * MAX_BREAK_SHARE

  return cues.map((cue, index) => {
    if (index === 0) return 1
    if (trustFlags && cue.breakBefore) return 1
    if (!(expected[index - 1] > 0)) return 0
    const relative = gaps[index - 1] / expected[index - 1]
    const strength = (relative - 1) / (PAUSE_FOR_FULL_BREAK - 1)
    return Math.min(MAX_PAUSE_STRENGTH, Math.max(0, strength))
  })
}

function pageCost(strengths: number[], from: number, to: number) {
  const inside = strengths.slice(from + 1, to).reduce((sum, value) => sum + value, 0)
  const cut = to < strengths.length ? 1 - strengths[to] : 0
  return SIZE_COST[to - from] + inside * CROSS_COST + cut * CUT_COST
}

// Cheapest split of the whole song, found by dynamic programming over cut points.
export function paginate(cues: Cue[]): Cue[][] {
  if (!cues.length) return [[]]

  const strengths = breakStrengths(cues)
  const best = [0]
  const cameFrom = [0]

  for (let to = 1; to <= cues.length; to += 1) {
    best[to] = Infinity
    for (let size = 1; size <= Math.min(MAX_LINES_PER_PAGE, to); size += 1) {
      const cost = best[to - size] + pageCost(strengths, to - size, to)
      if (cost < best[to]) {
        best[to] = cost
        cameFrom[to] = to - size
      }
    }
  }

  const pages: Cue[][] = []
  for (let to = cues.length; to > 0; to = cameFrom[to]) {
    pages.unshift(cues.slice(cameFrom[to], to))
  }
  return pages
}
