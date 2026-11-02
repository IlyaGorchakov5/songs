import { useCallback, useEffect, useMemo, useState } from 'react'
import { songs as seedSongs } from './songs'
import type { LibrarySong, Song } from './types'
import { mergeLibrary, sortLibrary } from './library'
import { loadUserSongs, saveUserSongs } from './storage'
import LibraryScreen from './screens/LibraryScreen'
import PerformScreen from './screens/PerformScreen'
import PagesScreen from './screens/PagesScreen'
import SongEditorScreen from './screens/SongEditorScreen'

type Screen =
  | { name: 'library' }
  | { name: 'perform'; songId: string }
  | { name: 'pages'; songId: string }
  | { name: 'editor'; songId?: string }

export default function App() {
  const [userSongs, setUserSongs] = useState<Song[]>(loadUserSongs)
  const [screen, setScreen] = useState<Screen>({ name: 'library' })

  useEffect(() => {
    saveUserSongs(userSongs)
  }, [userSongs])

  const library = useMemo(
    () => sortLibrary(mergeLibrary(seedSongs, userSongs)),
    [userSongs]
  )

  const openSong = useCallback((song: LibrarySong) => {
    setScreen({ name: 'perform', songId: song.id })
  }, [])

  const saveSong = useCallback((song: Song) => {
    setUserSongs((current) => {
      const exists = current.some((item) => item.id === song.id)
      return exists
        ? current.map((item) => (item.id === song.id ? song : item))
        : [...current, song]
    })
    setScreen({ name: 'library' })
  }, [])

  const deleteSong = useCallback((song: LibrarySong) => {
    setUserSongs((current) => current.filter((item) => item.id !== song.id))
  }, [])

  if (screen.name === 'editor') {
    const editing = library.find((song) => song.id === screen.songId)
    return (
      <SongEditorScreen
        initial={editing}
        existingIds={library.map((song) => song.id)}
        onSave={saveSong}
        onCancel={() => setScreen({ name: 'library' })}
      />
    )
  }

  if (screen.name === 'perform' || screen.name === 'pages') {
    const song = library.find((item) => item.id === screen.songId)
    if (song) {
      const back = () => setScreen({ name: 'library' })
      const toPages = () => setScreen({ name: 'pages', songId: song.id })
      const toLine = () => setScreen({ name: 'perform', songId: song.id })

      if (screen.name === 'pages') {
        return (
          <PagesScreen key={song.id} song={song} onBack={back} onSwitchMode={toLine} />
        )
      }
      // Without timestamps a clock has nothing to follow: lines are turned by hand.
      if (song.untimed) {
        return (
          <PagesScreen
            key={song.id}
            song={song}
            onBack={back}
            onSwitchMode={toPages}
            singleLine
          />
        )
      }
      return <PerformScreen key={song.id} song={song} onBack={back} onPages={toPages} />
    }
  }

  return (
    <LibraryScreen
      songs={library}
      onOpen={openSong}
      onAdd={() => setScreen({ name: 'editor' })}
      onEdit={(song) => setScreen({ name: 'editor', songId: song.id })}
      onDelete={deleteSong}
    />
  )
}
