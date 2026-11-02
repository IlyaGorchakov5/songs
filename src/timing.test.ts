import { describe, expect, test } from 'vitest'
import {
  MAX_SPEED,
  MIN_SPEED,
  clampSpeed,
  cuePlaybackTime,
  findActiveCueIndex,
  playbackToReferenceTime,
  solveTwoPoint,
  syncCueHere
} from './timing'
import type { Calibration, Cue } from './types'

const neutral: Calibration = { offset: 0, speed: 1 }
const cues: Cue[] = [
  { start: 10, text: 'one' },
  { start: 20, text: 'two' },
  { start: 30, text: 'three' }
]

describe('cuePlaybackTime', () => {
  test('shifts a cue by the offset when speed is neutral', () => {
    expect(cuePlaybackTime(20, { offset: 2.5, speed: 1 })).toBe(22.5)
  })

  test('compresses reference time when the backing track is faster', () => {
    expect(cuePlaybackTime(100, { offset: 0, speed: 1.05 })).toBeCloseTo(95.238, 3)
  })

  test('round-trips with playbackToReferenceTime', () => {
    const calibration: Calibration = { offset: -3.4, speed: 1.02 }
    const playback = cuePlaybackTime(42, calibration)
    expect(playbackToReferenceTime(playback, calibration)).toBeCloseTo(42, 6)
  })
})

describe('playbackToReferenceTime', () => {
  test('never returns a negative reference time', () => {
    expect(playbackToReferenceTime(1, { offset: 30, speed: 1 })).toBe(0)
  })
})

describe('findActiveCueIndex', () => {
  test('returns -1 for a song without cues', () => {
    expect(findActiveCueIndex([], 12, neutral)).toBe(-1)
  })

  test('returns the last cue that already started', () => {
    expect(findActiveCueIndex(cues, 25, neutral)).toBe(1)
  })

  test('treats a cue as active exactly at its start', () => {
    expect(findActiveCueIndex(cues, 20, neutral)).toBe(1)
  })

  test('stays on the first cue before the song starts', () => {
    expect(findActiveCueIndex(cues, 0, neutral)).toBe(0)
  })

  test('accounts for the offset', () => {
    expect(findActiveCueIndex(cues, 25, { offset: 10, speed: 1 })).toBe(0)
  })
})

describe('syncCueHere', () => {
  test('moves the offset so the cue starts now', () => {
    const result = syncCueHere({ start: 20, text: 'two' }, 26, neutral)
    expect(result.offset).toBe(6)
  })

  test('never changes speed', () => {
    const calibration: Calibration = { offset: 0, speed: 1.04 }
    expect(syncCueHere(cues[1], 33, calibration).speed).toBe(1.04)
  })

  test('returns a new object', () => {
    const calibration: Calibration = { offset: 0, speed: 1 }
    expect(syncCueHere(cues[0], 5, calibration)).not.toBe(calibration)
    expect(calibration.offset).toBe(0)
  })
})

describe('clampSpeed', () => {
  test('keeps a speed inside the allowed range', () => {
    expect(clampSpeed(1.01)).toBe(1.01)
  })

  test('clamps both ends', () => {
    expect(clampSpeed(2)).toBe(MAX_SPEED)
    expect(clampSpeed(0.1)).toBe(MIN_SPEED)
  })

  test('falls back to 1 for a broken number', () => {
    expect(clampSpeed(Number.NaN)).toBe(1)
  })
})

describe('solveTwoPoint', () => {
  test('solves offset and speed from two taps', () => {
    const result = solveTwoPoint(
      { reference: 10, playback: 12 },
      { reference: 110, playback: 112 }
    )

    expect(result).toEqual({
      ok: true,
      clamped: false,
      calibration: { speed: 1, offset: 2 }
    })
  })

  test('detects a slower backing track', () => {
    const result = solveTwoPoint(
      { reference: 20, playback: 20 },
      { reference: 120, playback: 122 }
    )

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.calibration.speed).toBeCloseTo(0.9804, 4)
    expect(result.calibration.offset).toBeCloseTo(-0.4, 4)
  })

  test('accepts the two taps in any order', () => {
    const first = { reference: 10, playback: 12 }
    const second = { reference: 110, playback: 112 }
    expect(solveTwoPoint(second, first)).toEqual(solveTwoPoint(first, second))
  })

  test('clamps an implausible tempo and keeps the first point exact', () => {
    const result = solveTwoPoint(
      { reference: 10, playback: 12 },
      { reference: 110, playback: 62 }
    )

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.clamped).toBe(true)
    expect(result.calibration.speed).toBe(MAX_SPEED)
    expect(cuePlaybackTime(10, result.calibration)).toBeCloseTo(12, 6)
  })

  test('refuses two taps that are too close to measure tempo', () => {
    const result = solveTwoPoint(
      { reference: 10, playback: 12 },
      { reference: 15, playback: 17 }
    )
    expect(result).toEqual({ ok: false, error: 'too-close' })
  })

  test('refuses a second tap that is not later in playback', () => {
    const result = solveTwoPoint(
      { reference: 10, playback: 40 },
      { reference: 110, playback: 30 }
    )
    expect(result).toEqual({ ok: false, error: 'not-forward' })
  })
})
