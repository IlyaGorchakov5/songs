import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CalibrationProfile, SongProfiles } from './types'
import { createProfile, loadProfiles, saveProfiles } from './storage'

export type ProfilesApi = {
  profiles: CalibrationProfile[]
  active: CalibrationProfile
  selectProfile: (id: string) => void
  updateActive: (
    change: (profile: CalibrationProfile) => Partial<CalibrationProfile>
  ) => void
  addProfile: (name: string, copyActive: boolean) => void
  renameActive: (name: string) => void
  removeActive: () => void
}

// Every change is written to localStorage right away — calibration is
// never explicitly saved by the user (product principle 6).
export function useProfiles(songId: string, sourceUrl?: string): ProfilesApi {
  const [state, setState] = useState<SongProfiles>(() => loadProfiles(songId, sourceUrl))

  useEffect(() => {
    setState(loadProfiles(songId, sourceUrl))
  }, [songId, sourceUrl])

  useEffect(() => {
    saveProfiles(songId, state)
  }, [songId, state])

  const active = useMemo(
    () => state.profiles.find((p) => p.id === state.activeId) ?? state.profiles[0],
    [state]
  )

  const selectProfile = useCallback((id: string) => {
    setState((current) =>
      current.profiles.some((p) => p.id === id) ? { ...current, activeId: id } : current
    )
  }, [])

  const updateActive = useCallback(
    (change: (profile: CalibrationProfile) => Partial<CalibrationProfile>) => {
      setState((current) => ({
        ...current,
        profiles: current.profiles.map((profile) =>
          profile.id === current.activeId ? { ...profile, ...change(profile) } : profile
        )
      }))
    },
    []
  )

  const addProfile = useCallback((name: string, copyActive: boolean) => {
    setState((current) => {
      const source = current.profiles.find((p) => p.id === current.activeId)
      const base = copyActive && source ? source : { offset: 0, speed: 1 }
      const created = createProfile(name, base)
      return { profiles: [...current.profiles, created], activeId: created.id }
    })
  }, [])

  const renameActive = useCallback((name: string) => {
    setState((current) => ({
      ...current,
      profiles: current.profiles.map((profile) =>
        profile.id === current.activeId ? { ...profile, name } : profile
      )
    }))
  }, [])

  const removeActive = useCallback(() => {
    setState((current) => {
      if (current.profiles.length < 2) return current
      const rest = current.profiles.filter((p) => p.id !== current.activeId)
      return { profiles: rest, activeId: rest[0].id }
    })
  }, [])

  return {
    profiles: state.profiles,
    active,
    selectProfile,
    updateActive,
    addProfile,
    renameActive,
    removeActive
  }
}
