import { describe, expect, test } from 'vitest'
import { breakStrengths, paginate } from './pages'
import type { Cue } from './types'

// Plain lyrics: start is the line number, so pauses say nothing.
function plain(stanzas: number[]): Cue[] {
  return stanzas
    .flatMap((size, stanza) =>
      Array.from({ length: size }, (_, line) => ({
        start: 0,
        text: `Куплет ${stanza + 1}, строка ${line + 1}`,
        ...(line === 0 && stanza > 0 ? { breakBefore: true } : {})
      }))
    )
    .map((cue, index) => ({ ...cue, start: index }))
}

const sizes = (pages: Cue[][]) => pages.map((page) => page.length)

describe('paginate', () => {
  test('without any hints it fills pages of four', () => {
    const cues = plain([10]).map(({ start, text }) => ({ start, text }))
    expect(sizes(paginate(cues))).toEqual([4, 3, 3])
  })

  test('follows three-line stanzas instead of cutting them', () => {
    expect(sizes(paginate(plain([3, 3, 3, 4, 2])))).toEqual([3, 3, 3, 4, 2])
  })

  test('splits a long stanza into pages of at most four lines', () => {
    const pages = paginate(plain([6, 3]))
    expect(sizes(pages)).toEqual([3, 3, 3])
    expect(pages.every((page) => page.length <= 4)).toBe(true)
  })

  test('cuts at the long pause in timed lyrics', () => {
    const line = (start: number) => ({ start, text: 'одинаковая строка' })
    const cues = [0, 4, 8, 20, 24, 28, 32].map(line)
    expect(sizes(paginate(cues))).toEqual([3, 4])
  })

  test('ignores blank lines that sit after almost every line', () => {
    const cues = plain([1, 1, 1, 1, 1, 1, 1, 1])
    expect(
      breakStrengths(cues)
        .slice(1)
        .every((value) => value === 0)
    ).toBe(true)
    expect(sizes(paginate(cues))).toEqual([4, 4])
  })

  test('an empty song still has one empty page', () => {
    expect(paginate([])).toEqual([[]])
  })
})
