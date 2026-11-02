import type { Calibration, CalibrationProfile, Song, SongProfiles } from './types'

const LEGACY_CALIBRATION_KEY = (songId: string) => `vocal-cue:calibration:${songId}`
const PROFILES_KEY = (songId: string) => `vocal-cue:profiles:${songId}`
const SONGS_KEY = 'vocal-cue:songs'

export const DEFAULT_CALIBRATION: Calibration = { offset: 0, speed: 1 }
export const DEFAULT_PROFILE_NAME = 'Original'

function readRaw(key: string) {
  try {
    return localStorage.getItem(key)
  } catch (error) {
    // Safari private mode throws on access instead of returning null.
    console.warn(`vocal-cue: cannot read ${key}`, error)
    return null
  }
}

function writeRaw(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch (error) {
    console.warn(`vocal-cue: cannot write ${key}`, error)
  }
}

function readJson<T>(key: string, isValid: (value: unknown) => value is T): T | null {
  const raw = readRaw(key)
  if (!raw) return null

  try {
    const parsed: unknown = JSON.parse(raw)
    return isValid(parsed) ? parsed : null
  } catch (error) {
    console.warn(`vocal-cue: cannot parse ${key}`, error)
    return null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isCalibrationLike(value: unknown): value is Calibration {
  if (!isRecord(value)) return false
  const { offset, speed } = value
  return (
    typeof offset === 'number' &&
    Number.isFinite(offset) &&
    typeof speed === 'number' &&
    Number.isFinite(speed) &&
    speed > 0
  )
}

function isProfile(value: unknown): value is CalibrationProfile {
  if (!isCalibrationLike(value)) return false
  const { id, name } = value as unknown as Record<string, unknown>
  return typeof id === 'string' && id.length > 0 && typeof name === 'string'
}

function isSongProfiles(value: unknown): value is SongProfiles {
  if (!isRecord(value)) return false
  const { profiles, activeId } = value
  return (
    Array.isArray(profiles) &&
    profiles.length > 0 &&
    profiles.every(isProfile) &&
    typeof activeId === 'string'
  )
}

function isCue(value: unknown): boolean {
  if (!isRecord(value)) return false
  return (
    typeof value.start === 'number' &&
    Number.isFinite(value.start) &&
    typeof value.text === 'string' &&
    (value.breakBefore === undefined || typeof value.breakBefore === 'boolean')
  )
}

function isSong(value: unknown): value is Song {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.title === 'string' &&
    typeof value.artist === 'string' &&
    Array.isArray(value.cues) &&
    value.cues.every(isCue)
  )
}

function isSongArray(value: unknown): value is Song[] {
  return Array.isArray(value) && value.every(isSong)
}

export function makeProfileId() {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function createProfile(
  name: string,
  base: Calibration = DEFAULT_CALIBRATION,
  sourceUrl?: string
): CalibrationProfile {
  return {
    id: makeProfileId(),
    name,
    offset: base.offset,
    speed: base.speed,
    ...(sourceUrl ? { sourceUrl } : {})
  }
}

// Kept only so an existing single-calibration install is not lost.
export function loadLegacyCalibration(songId: string): Calibration | null {
  const parsed = readJson(LEGACY_CALIBRATION_KEY(songId), isCalibrationLike)
  return parsed ? { offset: parsed.offset, speed: parsed.speed } : null
}

export function loadProfiles(songId: string, sourceUrl?: string): SongProfiles {
  const stored = readJson(PROFILES_KEY(songId), isSongProfiles)
  if (stored) {
    const activeExists = stored.profiles.some((p) => p.id === stored.activeId)
    return activeExists ? stored : { ...stored, activeId: stored.profiles[0].id }
  }

  const legacy = loadLegacyCalibration(songId)
  const first = createProfile(
    DEFAULT_PROFILE_NAME,
    legacy ?? DEFAULT_CALIBRATION,
    sourceUrl
  )
  return { profiles: [first], activeId: first.id }
}

export function saveProfiles(songId: string, data: SongProfiles) {
  writeRaw(PROFILES_KEY(songId), JSON.stringify(data))
}

export function loadUserSongs(): Song[] {
  return readJson(SONGS_KEY, isSongArray) ?? []
}

export function saveUserSongs(songs: Song[]) {
  writeRaw(SONGS_KEY, JSON.stringify(songs))
}
