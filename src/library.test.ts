import { describe, expect, test } from 'vitest'
import {
  makeSongId,
  mergeLibrary,
  pluralLines,
  searchSongs,
  sortLibrary
} from './library'
import type { Song } from './types'

function song(id: string, title: string, artist = 'Кто-то'): Song {
  return { id, title, artist, cues: [{ start: 1, text: 'Раз' }] }
}

const seed = [song('klen', 'Клён'), song('bereza', 'Берёза')]

describe('mergeLibrary', () => {
  test('marks where each song came from', () => {
    const merged = mergeLibrary(seed, [song('mine', 'Моя')])
    expect(merged.find((s) => s.id === 'mine')?.origin).toBe('user')
    expect(merged.find((s) => s.id === 'klen')?.origin).toBe('seed')
  })

  test('lets a user song override a seed song with the same id', () => {
    const merged = mergeLibrary(seed, [song('klen', 'Клён (мой текст)')])
    const matches = merged.filter((s) => s.id === 'klen')

    expect(matches).toHaveLength(1)
    expect(matches[0].title).toBe('Клён (мой текст)')
    expect(matches[0].origin).toBe('user')
  })
})

describe('sortLibrary', () => {
  test('sorts by title in Russian alphabetical order', () => {
    const sorted = sortLibrary(mergeLibrary(seed, []))
    expect(sorted.map((s) => s.title)).toEqual(['Берёза', 'Клён'])
  })

  test('does not mutate the input', () => {
    const input = mergeLibrary(seed, [])
    const before = [...input]
    sortLibrary(input)
    expect(input).toEqual(before)
  })
})

describe('searchSongs', () => {
  const songs = mergeLibrary(seed, [song('duet', 'Дуэт', 'Иванов')])

  test('returns everything for an empty query', () => {
    expect(searchSongs(songs, '  ')).toHaveLength(3)
  })

  test('matches the title regardless of case', () => {
    expect(searchSongs(songs, 'КЛЁ').map((s) => s.id)).toEqual(['klen'])
  })

  test('matches the artist too', () => {
    expect(searchSongs(songs, 'иванов').map((s) => s.id)).toEqual(['duet'])
  })
})

describe('makeSongId', () => {
  test('builds a slug from the title', () => {
    expect(makeSongId('Клён кудрявый', [])).toBe('клён-кудрявый')
  })

  test('adds a suffix when the slug is taken', () => {
    expect(makeSongId('Клён', ['клён'])).toBe('клён-2')
    expect(makeSongId('Клён', ['клён', 'клён-2'])).toBe('клён-3')
  })

  test('falls back to a constant for a title without letters', () => {
    expect(makeSongId('!!!', [])).toBe('song')
  })
})

describe('pluralLines', () => {
  test('agrees the noun with the count', () => {
    expect(pluralLines(1)).toBe('1 строка')
    expect(pluralLines(3)).toBe('3 строки')
    expect(pluralLines(5)).toBe('5 строк')
    expect(pluralLines(12)).toBe('12 строк')
    expect(pluralLines(21)).toBe('21 строка')
  })
})
