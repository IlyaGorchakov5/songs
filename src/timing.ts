import type { Anchor, Calibration, Cue } from './types'

// Tempo of a backing track never differs from the original by more than
// a few percent; anything outside this range is a mis-tap, not a tempo.
export const MIN_SPEED = 0.95
export const MAX_SPEED = 1.05

// Two anchors closer than this in reference time cannot give a usable
// tempo estimate — the human error of the taps dominates the result.
export const MIN_ANCHOR_GAP = 10

export function clampSpeed(speed: number) {
  if (!Number.isFinite(speed)) return 1
  return Math.min(MAX_SPEED, Math.max(MIN_SPEED, speed))
}

// Reference cue time -> expected playback time.
//
// playbackTime = referenceTime / speed + offset
//
// speed > 1 means text progression becomes slightly faster.
// offset > 0 means text starts later.
export function cuePlaybackTime(referenceTime: number, c: Calibration) {
  return referenceTime / c.speed + c.offset
}

export function playbackToReferenceTime(playbackTime: number, c: Calibration) {
  return Math.max(0, (playbackTime - c.offset) * c.speed)
}

export function findActiveCueIndex(cues: Cue[], playbackTime: number, c: Calibration) {
  if (!cues.length) return -1

  const refTime = playbackToReferenceTime(playbackTime, c)

  let result = 0
  for (let i = 0; i < cues.length; i++) {
    if (cues[i].start <= refTime) result = i
    else break
  }
  return result
}

// Re-anchor current cue to "now" by adjusting offset only.
// This is the safest one-tap calibration during singing.
export function syncCueHere(cue: Cue, playbackTime: number, c: Calibration): Calibration {
  return {
    ...c,
    offset: playbackTime - cue.start / c.speed
  }
}

export type TwoPointError = 'too-close' | 'not-forward'

export type TwoPointResult =
  | { ok: true; calibration: Calibration; clamped: boolean }
  | { ok: false; error: TwoPointError }

// Solve playbackTime = referenceTime / speed + offset from two taps.
//
//   speed  = (r2 - r1) / (p2 - p1)
//   offset = p1 - r1 / speed
//
// When the solved speed hits the clamp we recompute offset from the first
// anchor, so that point stays exact instead of both drifting.
export function solveTwoPoint(a: Anchor, b: Anchor): TwoPointResult {
  const [first, second] = a.reference <= b.reference ? [a, b] : [b, a]

  const referenceGap = second.reference - first.reference
  const playbackGap = second.playback - first.playback

  if (!Number.isFinite(referenceGap) || !Number.isFinite(playbackGap)) {
    return { ok: false, error: 'not-forward' }
  }
  if (playbackGap <= 0) return { ok: false, error: 'not-forward' }
  if (referenceGap < MIN_ANCHOR_GAP) return { ok: false, error: 'too-close' }

  const rawSpeed = referenceGap / playbackGap
  const speed = clampSpeed(rawSpeed)

  return {
    ok: true,
    clamped: speed !== rawSpeed,
    calibration: {
      speed,
      offset: first.playback - first.reference / speed
    }
  }
}
