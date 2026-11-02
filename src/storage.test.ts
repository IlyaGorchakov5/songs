import { describe, expect, test, vi } from 'vitest'
import {
  DEFAULT_PROFILE_NAME,
  createProfile,
  loadLegacyCalibration,
  loadProfiles,
  loadUserSongs,
  saveProfiles,
  saveUserSongs
} from './storage'
import type { Song } from './types'

const song: Song = {
  id: 'test-song',
  title: 'Тест',
  artist: 'Никто',
  cues: [{ start: 1, text: 'Раз' }]
}

describe('profiles', () => {
  test('creates a single default profile for a fresh song', () => {
    const { profiles, activeId } = loadProfiles('test-song')

    expect(profiles).toHaveLength(1)
    expect(profiles[0].name).toBe(DEFAULT_PROFILE_NAME)
    expect(profiles[0]).toMatchObject({ offset: 0, speed: 1 })
    expect(activeId).toBe(profiles[0].id)
  })

  test('stores the source url on the default profile when given', () => {
    const { profiles } = loadProfiles('test-song', 'https://x-minus.pro/track/1')
    expect(profiles[0].sourceUrl).toBe('https://x-minus.pro/track/1')
  })

  test('round-trips through localStorage', () => {
    const profile = createProfile('x-minus 744302', { offset: 1.4, speed: 1.02 })
    saveProfiles('test-song', { profiles: [profile], activeId: profile.id })

    const loaded = loadProfiles('test-song')
    expect(loaded.profiles[0]).toEqual(profile)
    expect(loaded.activeId).toBe(profile.id)
  })

  test('migrates a calibration saved by the previous version', () => {
    localStorage.setItem(
      'vocal-cue:calibration:test-song',
      JSON.stringify({ offset: -2.5, speed: 1.03 })
    )

    const { profiles } = loadProfiles('test-song')
    expect(profiles).toHaveLength(1)
    expect(profiles[0]).toMatchObject({
      name: DEFAULT_PROFILE_NAME,
      offset: -2.5,
      speed: 1.03
    })
  })

  test('ignores a legacy calibration with a broken speed', () => {
    localStorage.setItem(
      'vocal-cue:calibration:test-song',
      JSON.stringify({ offset: 1, speed: 0 })
    )
    expect(loadLegacyCalibration('test-song')).toBeNull()
    expect(loadProfiles('test-song').profiles[0].offset).toBe(0)
  })

  test('falls back to a default profile when the stored value is garbage', () => {
    localStorage.setItem('vocal-cue:profiles:test-song', '{ not json')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    expect(loadProfiles('test-song').profiles[0].offset).toBe(0)
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  test('repairs an activeId that points at a deleted profile', () => {
    const profile = createProfile('Original')
    saveProfiles('test-song', { profiles: [profile], activeId: 'gone' })
    expect(loadProfiles('test-song').activeId).toBe(profile.id)
  })
})

describe('user songs', () => {
  test('round-trip', () => {
    saveUserSongs([song])
    expect(loadUserSongs()).toEqual([song])
  })

  test('returns an empty list when nothing is stored', () => {
    expect(loadUserSongs()).toEqual([])
  })

  test('rejects a stored value that is not a song list', () => {
    localStorage.setItem('vocal-cue:songs', JSON.stringify([{ id: 'x' }]))
    expect(loadUserSongs()).toEqual([])
  })
})
