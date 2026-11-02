import type { LibrarySong, Song } from './types'

// User songs win over a seed song with the same id, so a seeded song
// can be corrected without editing the code.
export function mergeLibrary(seed: Song[], user: Song[]): LibrarySong[] {
  const userIds = new Set(user.map((song) => song.id))
  return [
    ...user.map((song): LibrarySong => ({ ...song, origin: 'user' })),
    ...seed
      .filter((song) => !userIds.has(song.id))
      .map((song): LibrarySong => ({ ...song, origin: 'seed' }))
  ]
}

export function sortLibrary(songs: LibrarySong[]): LibrarySong[] {
  return [...songs].sort((a, b) => a.title.localeCompare(b.title, 'ru'))
}

export function searchSongs(songs: LibrarySong[], query: string): LibrarySong[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return songs

  return songs.filter((song) =>
    `${song.title} ${song.artist}`.toLowerCase().includes(needle)
  )
}

function slugify(title: string) {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9а-яё]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'song'
  )
}

export function makeSongId(title: string, existingIds: string[]): string {
  const base = slugify(title)
  if (!existingIds.includes(base)) return base

  let suffix = 2
  while (existingIds.includes(`${base}-${suffix}`)) suffix += 1
  return `${base}-${suffix}`
}

// «1 строка», «2 строки», «5 строк» — счётчик на карточке песни.
export function pluralLines(count: number) {
  const tail = count % 100
  if (tail >= 11 && tail <= 14) return `${count} строк`
  switch (count % 10) {
    case 1:
      return `${count} строка`
    case 2:
    case 3:
    case 4:
      return `${count} строки`
    default:
      return `${count} строк`
  }
}
